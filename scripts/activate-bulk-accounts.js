'use strict';

const { chromium } = require('playwright');
const fs   = require('fs');
const path = require('path');

const env = process.env.ENV ?? 'stag';
require('dotenv').config({ path: path.join(__dirname, '..', `.env.${env}`) });

const INTERNAL_API  = 'https://internal-services.stag.tribox.me/national-service/v1/api';
const X_API_KEY     = process.env.X_API_KEY;
const RECAPTCHA     = process.env.RECAPTCHA_TOKEN;
const BULK_PASSWORD = process.env.BULK_PASSWORD ?? 'Trident1234@';
const ACCOUNTS_FILE = path.join(__dirname, '..', 'test-data', 'bulkStaffAccounts.json');

const API_HEADERS = {
    'Content-Type':               'application/json',
    'Accept':                     'application/json, text/plain, */*',
    'x-api-key':                  X_API_KEY,
    'recaptcha-token':            RECAPTCHA,
    'ngrok-skip-browser-warning': 'true',
    'allowRetry':                 'true',
};

async function getAdminToken() {
    await fetch(`${INTERNAL_API}/admin/auth/login-email/request`, {
        method: 'POST', headers: API_HEADERS,
        body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }),
    });
    const r = await fetch(`${INTERNAL_API}/admin/auth/login-email/verify`, {
        method: 'POST', headers: API_HEADERS,
        body: JSON.stringify({ email: process.env.ADMIN_EMAIL, otp: process.env.OTP_CODE }),
    });
    return (await r.json()).data.accessToken;
}

async function sendActivationEmail(adminToken, accountId) {
    const res = await fetch(`${INTERNAL_API}/operator/${accountId}/request-active`, {
        method: 'POST',
        headers: { ...API_HEADERS, Authorization: `Bearer ${adminToken}` },
    });
    return res.ok || res.status === 201;
}

async function activateAccount(token, hex) {
    const res = await fetch(`${INTERNAL_API}/admin/account/active`, {
        method: 'POST', headers: API_HEADERS,
        body: JSON.stringify({ token, hex, password: BULK_PASSWORD }),
    });
    const data = await res.json();
    return { ok: res.ok, data };
}

// Read yopmail inbox using browser cookies (no CAPTCHA after first solve)
async function getActivationLink(username, cookieHeader) {
    const res = await fetch(
        `https://yopmail.com/inbox?login=${username}&p=1&d=&ctrl=&v=9.3&r_c=&id=`,
        { headers: { Cookie: cookieHeader, 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36', Accept: 'text/html' } }
    );
    const html = await res.text();

    // Extract email IDs from inbox list
    const emailIds = [...html.matchAll(/id="([^"]+)"\s+class="[^"]*mctn/g)].map(m => m[1]);
    if (!emailIds.length) {
        // Try alternative pattern
        const altIds = [...html.matchAll(/class="[^"]*mctn[^"]*"[^>]*id="([^"]+)"/g)].map(m => m[1]);
        if (!altIds.length) return null;
        emailIds.push(...altIds);
    }

    // Read the first email body
    const emailId = emailIds[0];
    const mailRes = await fetch(
        `https://yopmail.com/mail?b=${emailId}&login=${username}&p=1&d=&ctrl=&v=9.3&r_c=&id=`,
        { headers: { Cookie: cookieHeader, 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36', Accept: 'text/html' } }
    );
    const mailHtml = await mailRes.text();

    // Extract activation link
    const match = mailHtml.match(/https:\/\/[^"'\s]*create-password[^"'\s]*/);
    return match ? match[0] : null;
}

function parseTokenHex(url) {
    try {
        const u = new URL(url);
        return { token: u.searchParams.get('token'), hex: u.searchParams.get('hex') };
    } catch { return { token: null, hex: null }; }
}

async function getCookiesFromBrowser() {
    console.log('Opening browser to solve CAPTCHA...');
    const browser = await chromium.launch({ headless: false, channel: 'chrome' });
    const context = await browser.newContext();
    const page    = await context.newPage();

    await page.goto('https://yopmail.com', { waitUntil: 'domcontentloaded' });
    await page.locator('#login').fill('rdcbulk01');
    await page.keyboard.press('Enter');

    // Step 1: Wait for CAPTCHA to appear (up to 15s)
    console.log('\n⚠️  Waiting for CAPTCHA to load...');
    let captchaAppeared = false;
    for (let i = 0; i < 15; i++) {
        await page.waitForTimeout(1000);
        const frames = page.frames();
        if (frames.some(f => f.url().includes('recaptcha/api2/anchor'))) {
            captchaAppeared = true;
            console.log('CAPTCHA detected. Solve it in the browser window.');
            console.log('Waiting up to 120s...\n');
            break;
        }
    }
    if (!captchaAppeared) {
        console.log('No CAPTCHA detected — proceeding.\n');
    }

    // Step 2: Wait for CAPTCHA to disappear (user solved it)
    let cookieHeader = null;
    for (let i = 0; i < 120; i++) {
        await page.waitForTimeout(1000);
        const frames = page.frames();
        const hasCaptcha = frames.some(f => f.url().includes('recaptcha/api2/anchor'));
        if (!hasCaptcha) {
            await page.waitForTimeout(2000);
            const cookies = await context.cookies('https://yopmail.com');
            cookieHeader = cookies.map(c => `${c.name}=${c.value}`).join('; ');
            console.log('CAPTCHA solved! Cookies captured.\n');
            break;
        }
        if (i % 15 === 14) console.log(`  Still waiting... (${i + 1}s)`);
    }

    await browser.close();
    return cookieHeader;
}

async function main() {
    const accounts = JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf8'));
    const pending  = accounts.filter(a => a.success && a.accountId && !a.activated);

    console.log(`Found ${pending.length} accounts to activate.\n`);

    // Step 1: Get session cookies from browser (user solves CAPTCHA once)
    const cookieHeader = await getCookiesFromBrowser();
    if (!cookieHeader) {
        console.error('Failed to get cookies — CAPTCHA not solved in time.');
        process.exit(1);
    }

    // Step 2: Get fresh admin token
    const adminToken = await getAdminToken();

    let activated = 0;
    let failed    = 0;

    for (const account of pending) {
        const username = account.email.split('@')[0];
        process.stdout.write(`[${account.email}] Sending activation email... `);

        // Send fresh activation email
        const sent = await sendActivationEmail(adminToken, account.accountId);
        if (!sent) { console.log('✗  Failed to send'); failed++; continue; }

        // Wait for email to arrive
        await new Promise(r => setTimeout(r, 4000));

        // Read inbox
        process.stdout.write('reading inbox... ');
        const link = await getActivationLink(username, cookieHeader);
        if (!link) {
            console.log('✗  No activation email found');
            failed++;
            continue;
        }

        const { token, hex } = parseTokenHex(link);
        if (!token || !hex) {
            console.log(`✗  Cannot parse link: ${link}`);
            failed++;
            continue;
        }

        // Activate
        process.stdout.write('activating... ');
        const result = await activateAccount(token, hex);
        if (result.ok) {
            account.activated = true;
            account.password  = BULK_PASSWORD;
            console.log('✓');
            activated++;
        } else {
            console.log(`✗  ${JSON.stringify(result.data)}`);
            failed++;
        }
    }

    fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(accounts, null, 2));
    console.log(`\nDone: ${activated} activated, ${failed} failed.`);
    console.log(`Saved to ${ACCOUNTS_FILE}`);
}

main().catch(err => {
    console.error('Fatal:', err.message);
    process.exit(1);
});
