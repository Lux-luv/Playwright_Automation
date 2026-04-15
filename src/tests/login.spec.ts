import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/loginPage';
import { OtpPage } from '../pages/otpPage';
import { validAdmin, loginTestData } from '../../test-data/login.data';

test.describe('Login', () => {
    let loginPage: LoginPage;
    let otpPage: OtpPage;

    // Clear saved session — all login tests must go through the real login form
    test.use({ storageState: { cookies: [], origins: [] } });

    test.beforeEach(async ({ page }) => {
        loginPage = new LoginPage(page);
        otpPage = new OtpPage(page);
        await loginPage.goLoginPage();
    });

    // ─── Happy Path ───────────────────────────────────────────────────────────
    test.describe('Happy Path', () => {
        test('Should login successfully with valid org code, email, password and OTP', async () => {
            await loginPage.submitCredentials(validAdmin.orgCode, validAdmin.email, validAdmin.password);
            await otpPage.waitForOtpPage();
            await otpPage.inputOTP(validAdmin.otpCode!);
            await otpPage.submitOTP();
            // Confirm login succeeded — sidebar is visible for any authenticated user
            await expect(loginPage.page.getByText('Log Out')).toBeVisible({ timeout: 15000 });
        });

        test('Should land on accessible page after login', async () => {
            await loginPage.submitCredentials(validAdmin.orgCode, validAdmin.email, validAdmin.password);
            await otpPage.waitForOtpPage();
            await otpPage.inputOTP(validAdmin.otpCode!);
            await otpPage.submitOTP();
            await loginPage.page.waitForLoadState('networkidle');
            await expect(loginPage.page).not.toHaveURL(/403/, { timeout: 15000 });
        });
    });

    // ─── Org Code Validation ──────────────────────────────────────────────────
    test.describe('Org Code Validation', () => {
        test('Should show error when org code is invalid', async () => {
            await loginPage.orgCodeInputSel.fill(loginTestData.wrongOrgCode.orgCode);
            await loginPage.loginBtnSel.click();
            await expect(loginPage.errorMessageSel.first()).toBeVisible();
        });
    });

    // ─── Email Validation ─────────────────────────────────────────────────────
    test.describe('Email Validation', () => {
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
        test('Should show error when OTP is wrong', async () => {
            await loginPage.submitCredentials(validAdmin.orgCode, validAdmin.email, validAdmin.password);
            await otpPage.waitForOtpPage();
            await otpPage.inputOTP('000000');
            await otpPage.submitOTP();
            await expect(otpPage.dialogSel).toBeVisible();
        });

        test('Should show resend option and allow requesting new OTP after timeout', async () => {
            test.slow(); // waits 65s for OTP to expire
            await loginPage.submitCredentials(validAdmin.orgCode, validAdmin.email, validAdmin.password);
            await otpPage.waitForOtpPage();
            await loginPage.page.waitForTimeout(65000); // wait for OTP to expire
            // Resend link appears when timer hits 00:00
            await expect(otpPage.resendOtpSel).toBeVisible();
            await otpPage.resendOtpSel.click();
            // After resend — stays on OTP page, inputs ready for new code
            await expect(otpPage.otpInputSel.first()).toBeVisible();
        });
    });

    // ─── Stag-only tests ──────────────────────────────────────────────────────
    // test.describe('Some Stag Feature @stag', () => {
    //     test('Should do something only on stag @stag', async () => { });
    // });

    // ─── UAT-only tests ───────────────────────────────────────────────────────
    // test.describe('Some UAT Feature @uat', () => {
    //     test('Should do something only on UAT @uat', async () => { });
    // });
});
