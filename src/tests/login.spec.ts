import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/loginPage';
import { OtpPage } from '../pages/otpPage';
import { validAdmin, loginTestData } from '../../test-data/login.data';
import { BASE_URL } from '../utils/utils';
import { ROUTES } from '../config/routes';

test.describe('Login @stag', () => {
    let loginPage: LoginPage;
    let otpPage: OtpPage;

    // ─── Happy Path ───────────────────────────────────────────────────────────
    // Uses saved session from global-setup — no OTP needed here.
    // Navigate to a protected route: if session is valid, the app loads it.
    // If session is invalid, the app redirects to the login page.
    test.describe('Happy Path', () => {
        test.beforeEach(async ({ page }) => {
            loginPage = new LoginPage(page);
            otpPage = new OtpPage(page);
            await page.goto(BASE_URL + ROUTES.queryCitizen);
            await page.waitForLoadState('networkidle');
        });

        test('Should land on authenticated app after login', async ({ page }) => {
            await expect(page.getByText('Log Out')).toBeVisible({ timeout: 15000 });
        });
    });

    // ─── Org Code Validation ──────────────────────────────────────────────────
    test.describe('Org Code Validation', () => {
        test.use({ storageState: { cookies: [], origins: [] } });
        test.beforeEach(async ({ page }) => {
            loginPage = new LoginPage(page);
            otpPage = new OtpPage(page);
            await loginPage.goLoginPage();
        });

        test('Should show error when org code is invalid', async () => {
            await loginPage.orgCodeInputSel.fill(loginTestData.wrongOrgCode.orgCode);
            await loginPage.loginBtnSel.click();
            await expect(loginPage.errorMessageSel.first()).toBeVisible();
        });
    });

    // ─── Email Validation ─────────────────────────────────────────────────────
    test.describe('Email Validation', () => {
        test.use({ storageState: { cookies: [], origins: [] } });
        test.beforeEach(async ({ page }) => {
            loginPage = new LoginPage(page);
            otpPage = new OtpPage(page);
            await loginPage.goLoginPage();
        });

        test('Should show error when email is empty', async () => {
            await loginPage.orgCodeInputSel.fill(loginTestData.emptyEmail.orgCode);
            await loginPage.stationSelectSel.click();
            await loginPage.stationOptionSel.waitFor({ state: 'visible' });
            await loginPage.stationOptionSel.click();
            await loginPage.emailInputSel.fill(loginTestData.emptyEmail.email);
            await loginPage.passwordInputSel.fill(loginTestData.emptyEmail.password);
            await loginPage.loginBtnSel.click();
            await expect(loginPage.errorMessageSel.first()).toBeVisible();
        });

        test('Should show error when email format is invalid', async () => {
            await loginPage.orgCodeInputSel.fill(loginTestData.invalidEmailFormat.orgCode);
            await loginPage.stationSelectSel.click();
            await loginPage.stationOptionSel.waitFor({ state: 'visible' });
            await loginPage.stationOptionSel.click();
            await loginPage.emailInputSel.fill(loginTestData.invalidEmailFormat.email);
            await loginPage.passwordInputSel.fill(loginTestData.invalidEmailFormat.password);
            await loginPage.loginBtnSel.click();
            await expect(loginPage.errorMessageSel.first()).toBeVisible();
        });

        test('Should show error when email is not registered', async () => {
            await loginPage.orgCodeInputSel.fill(loginTestData.unregisteredEmail.orgCode);
            await loginPage.stationSelectSel.click();
            await loginPage.stationOptionSel.waitFor({ state: 'visible' });
            await loginPage.stationOptionSel.click();
            await loginPage.emailInputSel.fill(loginTestData.unregisteredEmail.email);
            await loginPage.passwordInputSel.fill(loginTestData.unregisteredEmail.password);
            await loginPage.loginBtnSel.click();
            await expect(loginPage.dialogSel).toBeVisible();
        });
    });

    // ─── Password Validation ──────────────────────────────────────────────────
    test.describe('Password Validation', () => {
        test.use({ storageState: { cookies: [], origins: [] } });
        test.beforeEach(async ({ page }) => {
            loginPage = new LoginPage(page);
            otpPage = new OtpPage(page);
            await loginPage.goLoginPage();
        });

        test('Should show error when password is empty', async () => {
            await loginPage.orgCodeInputSel.fill(loginTestData.emptyPassword.orgCode);
            await loginPage.stationSelectSel.click();
            await loginPage.stationOptionSel.waitFor({ state: 'visible' });
            await loginPage.stationOptionSel.click();
            await loginPage.emailInputSel.fill(loginTestData.emptyPassword.email);
            await loginPage.passwordInputSel.fill(loginTestData.emptyPassword.password);
            await loginPage.loginBtnSel.click();
            await expect(loginPage.errorMessageSel.first()).toBeVisible();
        });

        test('Should show error when password is wrong', async () => {
            await loginPage.orgCodeInputSel.fill(loginTestData.wrongPassword.orgCode);
            await loginPage.stationSelectSel.click();
            await loginPage.stationOptionSel.waitFor({ state: 'visible' });
            await loginPage.stationOptionSel.click();
            await loginPage.emailInputSel.fill(loginTestData.wrongPassword.email);
            await loginPage.passwordInputSel.fill(loginTestData.wrongPassword.password);
            await loginPage.loginBtnSel.click();
            await expect(loginPage.errorMessageSel.first()).toBeVisible();
        });

        test('Should show error when both email and password are empty', async () => {
            await loginPage.orgCodeInputSel.fill(loginTestData.bothEmpty.orgCode);
            await loginPage.stationSelectSel.click();
            await loginPage.stationOptionSel.waitFor({ state: 'visible' });
            await loginPage.stationOptionSel.click();
            await loginPage.emailInputSel.fill(loginTestData.bothEmpty.email);
            await loginPage.passwordInputSel.fill(loginTestData.bothEmpty.password);
            await loginPage.loginBtnSel.click();
            await expect(loginPage.errorMessageSel.first()).toBeVisible();
        });
    });

    // ─── OTP Validation ───────────────────────────────────────────────────────
    test.describe('OTP Validation', () => {
        test.use({ storageState: { cookies: [], origins: [] } });
        test.beforeEach(async ({ page }) => {
            loginPage = new LoginPage(page);
            otpPage = new OtpPage(page);
            await loginPage.goLoginPage();
        });

        test('Should show error when OTP is wrong', async () => {
            test.slow(); // full login + OTP flow takes ~25s under parallel load
            await loginPage.submitCredentials(validAdmin.orgCode, validAdmin.email, validAdmin.password);
            await otpPage.waitForOtpPage();
            await otpPage.inputOTP('000000');
            await otpPage.submitOTP();
            await expect(otpPage.dialogSel).toBeVisible();
        });

    });

});
