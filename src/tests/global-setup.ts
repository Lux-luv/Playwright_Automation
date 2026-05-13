import { chromium } from '@playwright/test';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
import { LoginPage } from '../pages/loginPage';
import { OtpPage } from '../pages/otpPage';

const env = process.env.ENV ?? 'stag';
dotenv.config({ path: `.env.${env}` });

const AUTH_FILE = path.join(__dirname, `../../playwright/.auth/user-${env}.json`);

const geoFile = path.join(__dirname, '../../.geo.json');
const geo: { lat: number; lon: number } = fs.existsSync(geoFile)
    ? JSON.parse(fs.readFileSync(geoFile, 'utf8'))
    : { lat: 10.77, lon: 106.70 };

async function globalSetup() {
    if (fs.existsSync(AUTH_FILE)) {
        console.log(`Auth session already exists for [${env}], skipping login...`);
        return;
    }

    fs.mkdirSync(path.dirname(AUTH_FILE), { recursive: true });

    const browser = await chromium.launch({
        headless: false,
        channel: 'chrome',
        args: ['--disable-blink-features=AutomationControlled'],
    });
    const context = await browser.newContext({
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36',
        permissions: ['geolocation'],
        geolocation: { latitude: geo.lat, longitude: geo.lon },
    });

    await context.addInitScript(() => {
        Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
        // @ts-ignore
        delete window.cdc_adoQpoasnfa76pfcZLmcfl_Array;
        // @ts-ignore
        delete window.cdc_adoQpoasnfa76pfcZLmcfl_Promise;
        // @ts-ignore
        delete window.cdc_adoQpoasnfa76pfcZLmcfl_Symbol;
    });

    const page = await context.newPage();
    const loginPage = new LoginPage(page);
    const otpPage = new OtpPage(page);

    // Capture network and console errors to surface backend issues on failure
    const apiErrors: string[] = [];
    const consoleErrors: string[] = [];

    page.on('response', res => {
        if (res.status() >= 400) {
            apiErrors.push(`[${res.status()}] ${res.request().method()} ${res.url()}`);
        }
    });
    page.on('requestfailed', req => {
        apiErrors.push(`[FAILED] ${req.method()} ${req.url()} — ${req.failure()?.errorText}`);
    });
    page.on('console', msg => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    console.log(`Logging in to [${env}] to save auth session...`);
    try {
        await loginPage.goLoginPage();
        await loginPage.submitCredentials(
            process.env.ORG_CODE!,
            process.env.EMAIL!,
            process.env.PASSWORD!
        );
        await otpPage.waitForOtpPage();
        await otpPage.inputOTP(process.env.OTP_CODE!);
        await otpPage.submitOTP();

        // Wait until navigated away from the login page
        await page.waitForURL(url => !url.toString().includes('login-operator'), { timeout: 30000 });
    } catch (err) {
        const screenshotPath = path.join(__dirname, '../../login-failure.png');
        await page.screenshot({ path: screenshotPath, fullPage: true });
        console.error(`[login-failure] Screenshot saved → ${screenshotPath}`);

        const lines: string[] = [`Page URL: ${page.url()}`];
        if (apiErrors.length > 0)     lines.push('API errors:\n' + apiErrors.map(e => `  ${e}`).join('\n'));
        if (consoleErrors.length > 0) lines.push('Console errors:\n' + consoleErrors.map(e => `  ${e}`).join('\n'));
        lines.push(`Original error: ${(err as Error).message}`);
        throw new Error(lines.join('\n'));
    }
    console.log('Login successful! Saving session...');

    await context.storageState({ path: AUTH_FILE });
    await browser.close();

    console.log(`Session saved to ${AUTH_FILE}`);
}

export default globalSetup;
