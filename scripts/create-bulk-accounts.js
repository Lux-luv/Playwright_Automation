'use strict';

const fs   = require('fs');
const path = require('path');

const env = process.env.ENV ?? 'stag';
require('dotenv').config({ path: path.join(__dirname, '..', `.env.${env}`) });

const INTERNAL_API   = 'https://internal-services.stag.tribox.me/national-service/v1/api';
const ADMIN_EMAIL    = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const OTP_CODE       = process.env.OTP_CODE;
const X_API_KEY      = process.env.X_API_KEY;
const RECAPTCHA      = process.env.RECAPTCHA_TOKEN;
const ORG_ID         = process.env.BULK_ORGANIZATION_ID;
const STATION_ID     = process.env.BULK_STATION_ID;
const ROLE_ID        = process.env.BULK_ROLE_ID;
const BULK_START     = parseInt(process.env.BULK_START  ?? '1',  10);
const BULK_COUNT     = parseInt(process.env.BULK_COUNT  ?? '50', 10);

const OUTPUT_FILE = path.join(__dirname, '..', 'test-data', 'bulkStaffAccounts.json');

const COMMON_HEADERS = {
    'Content-Type':               'application/json',
    'Accept':                     'application/json, text/plain, */*',
    'x-api-key':                  X_API_KEY,
    'recaptcha-token':            RECAPTCHA,
    'ngrok-skip-browser-warning': 'true',
    'Access-Control-Allow-Origin':'*',
    'allowRetry':                 'true',
};

async function post(url, extraHeaders, body) {
    const res  = await fetch(url, {
        method:  'POST',
        headers: { ...COMMON_HEADERS, ...extraHeaders },
        body:    JSON.stringify(body),
    });
    const data = await res.json();
    return { ok: res.ok, status: res.status, data };
}

async function adminLogin() {
    console.log('Logging in as admin...');

    const step1 = await post(`${INTERNAL_API}/admin/auth/login-email/request`, {}, {
        email:    ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
    });
    if (!step1.ok) throw new Error(`Login request failed ${step1.status}: ${JSON.stringify(step1.data)}`);

    const step2 = await post(`${INTERNAL_API}/admin/auth/login-email/verify`, {}, {
        email: ADMIN_EMAIL,
        otp:   OTP_CODE,
    });
    if (!step2.ok) throw new Error(`OTP verify failed ${step2.status}: ${JSON.stringify(step2.data)}`);

    const token = step2.data?.data?.accessToken;
    if (!token) throw new Error(`No token in verify response: ${JSON.stringify(step2.data)}`);

    console.log('Admin login successful.\n');
    return token;
}

async function createAccount(token, index) {
    const pad   = String(index).padStart(2, '0');
    const email = `rdcbulk${pad}@yopmail.com`;
    const phone = `0901${String(index).padStart(6, '0')}`;

    const { ok, status, data } = await post(
        `${INTERNAL_API}/operator/member/create`,
        { Authorization: `Bearer ${token}` },
        {
            firstName:      'RDC',
            lastName:       `Bulk${pad}`,
            phone,
            email,
            dob:            '2000-01-01T00:00:00.000Z',
            isOffshoreStaff: false,
            organizationId: ORG_ID,
            stationRoles:   [{ roleId: ROLE_ID, stationId: STATION_ID }],
            phoneCode:      '243',
            dayOfBirth:     '01',
            monthOfBirth:   '01',
            yearOfBirth:    '2000',
        }
    );

    console.log(`  API response: ${JSON.stringify(data)}`);
    if (!ok) return { email, phone, success: false, error: `${status}: ${JSON.stringify(data)}` };
    return { email, phone, success: true };
}

async function main() {
    const token   = await adminLogin();
    const results = [];

    for (let i = BULK_START; i <= BULK_COUNT; i++) {
        const pad = String(i).padStart(2, '0');
        process.stdout.write(`[${pad}/${BULK_COUNT}] rdcbulk${pad}@yopmail.com ... `);
        const result = await createAccount(token, i);
        results.push(result);
        console.log(result.success ? '✓' : `✗  ${result.error}`);
    }

    const succeeded = results.filter(r => r.success);
    const failed    = results.filter(r => !r.success);

    console.log(`\nDone: ${succeeded.length} created, ${failed.length} failed.`);

    // Merge with existing results so re-runs don't lose previously created accounts
    let existing = [];
    if (fs.existsSync(OUTPUT_FILE)) {
        existing = JSON.parse(fs.readFileSync(OUTPUT_FILE, 'utf8'));
    }
    const merged = [...existing];
    for (const r of results) {
        const idx = merged.findIndex(e => e.email === r.email);
        if (idx >= 0) merged[idx] = r; else merged.push(r);
    }
    merged.sort((a, b) => a.email.localeCompare(b.email));

    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(merged, null, 2));
    console.log(`Saved to ${OUTPUT_FILE} (total: ${merged.length} accounts)`);

    if (failed.length) {
        console.log('\nFailed accounts:');
        failed.forEach(f => console.log(`  ${f.email}: ${f.error}`));
        process.exit(1);
    }
}

main().catch(err => {
    console.error('Fatal:', err.message);
    process.exit(1);
});
