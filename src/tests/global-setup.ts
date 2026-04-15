import { chromium } from '@playwright/test';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
import { LoginPage } from '../pages/loginPage';
import { OtpPage } from '../pages/otpPage';

const env = process.env.ENV ?? 'stag';
dotenv.config({ path: `.env.${env}` });

const AUTH_FILE = path.join(__dirname, `../../playwright/.auth/user-${env}.json`);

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
        geolocation: { latitude: 10.762622, longitude: 106.660172 },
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

    console.log(`Logging in to [${env}] to save auth session...`);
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
    console.log('Login successful! Saving session...');

    await context.storageState({ path: AUTH_FILE });
    await browser.close();

    console.log(`Session saved to ${AUTH_FILE}`);
}

export default globalSetup;
