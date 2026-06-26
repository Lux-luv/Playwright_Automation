import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/loginPage';
import { ForgotPasswordPage } from '../pages/forgotPasswordPage';
import { validForgotPassword, forgotPasswordTestData } from '../../test-data/forgotPassword.data';

test.describe('Forgot Password @stag', () => {
    let loginPage: LoginPage;
    let forgotPasswordPage: ForgotPasswordPage;

    // Clear saved session — all forgot password tests must go through the real form
    test.use({ storageState: { cookies: [], origins: [] } });

    test.beforeEach(async ({ page }) => {
        loginPage = new LoginPage(page);
        forgotPasswordPage = new ForgotPasswordPage(page);
        await loginPage.goLoginPage();
        await loginPage.forgotPasswordLinkSel.click();
    });

    // ─── Happy Path ───────────────────────────────────────────────────────────
    test.describe('Happy Path', () => {
        test('Should reset password successfully with valid org code, employee ID and email', async () => {
            await forgotPasswordPage.submitForgotPassword(
                validForgotPassword.orgCode,
                validForgotPassword.employeeId,
                validForgotPassword.email,
            );
            await forgotPasswordPage.confirmResetBtnSel.waitFor({ state: 'visible' });
            await forgotPasswordPage.confirmResetBtnSel.click();
            // Success — a dialog with Okay button appears confirming reset link was sent
            await expect(forgotPasswordPage.dialogOkBtnSel).toBeVisible({ timeout: 10000 });
            await forgotPasswordPage.dialogOkBtnSel.click();
            // After clicking Okay — redirected back to login page
            await expect(loginPage.loginBtnSel).toBeVisible({ timeout: 10000 });
        });
    });

    // ─── Org Code Validation ──────────────────────────────────────────────────
    test.describe('Org Code Validation', () => {
        test('Should show error dialog when org code is invalid', async () => {
            await forgotPasswordPage.submitForgotPassword(
                forgotPasswordTestData.wrongOrgCode.orgCode,
                forgotPasswordTestData.wrongOrgCode.employeeId,
                forgotPasswordTestData.wrongOrgCode.email,
            );
            await forgotPasswordPage.confirmResetBtnSel.waitFor({ state: 'visible' });
            await forgotPasswordPage.confirmResetBtnSel.click();
            // Wait for confirm dialog to fully close before asserting error dialog
            await forgotPasswordPage.confirmResetBtnSel.waitFor({ state: 'hidden' });
            await expect(forgotPasswordPage.dialogSel).toBeVisible({ timeout: 10000 });
        });

        test('Should block submission when org code is empty', async () => {
            await forgotPasswordPage.submitForgotPassword(
                forgotPasswordTestData.emptyOrgCode.orgCode,
                forgotPasswordTestData.emptyOrgCode.employeeId,
                forgotPasswordTestData.emptyOrgCode.email,
            );
            // Form blocked — confirm dialog must NOT appear
            await expect(forgotPasswordPage.confirmResetBtnSel).not.toBeVisible({ timeout: 3000 });
        });
    });

    // ─── Employee ID Validation ───────────────────────────────────────────────
    test.describe('Employee ID Validation', () => {
        test('Should show error dialog when employee ID is invalid', async () => {
            await forgotPasswordPage.submitForgotPassword(
                forgotPasswordTestData.wrongEmployeeId.orgCode,
                forgotPasswordTestData.wrongEmployeeId.employeeId,
                forgotPasswordTestData.wrongEmployeeId.email,
            );
            await forgotPasswordPage.confirmResetBtnSel.waitFor({ state: 'visible' });
            await forgotPasswordPage.confirmResetBtnSel.click();
            // Wait for confirm dialog to fully close before asserting error dialog
            await forgotPasswordPage.confirmResetBtnSel.waitFor({ state: 'hidden' });
            await expect(forgotPasswordPage.dialogSel).toBeVisible({ timeout: 10000 });
        });

        test('Should block submission when employee ID is empty', async () => {
            await forgotPasswordPage.submitForgotPassword(
                forgotPasswordTestData.emptyEmployeeId.orgCode,
                forgotPasswordTestData.emptyEmployeeId.employeeId,
                forgotPasswordTestData.emptyEmployeeId.email,
            );
            // Form blocked — confirm dialog must NOT appear
            await expect(forgotPasswordPage.confirmResetBtnSel).not.toBeVisible({ timeout: 3000 });
        });
    });

    // ─── Email Validation ─────────────────────────────────────────────────────
    test.describe('Email Validation', () => {
        test('Should show error when email is empty', async () => {
            await forgotPasswordPage.submitForgotPassword(
                forgotPasswordTestData.emptyEmail.orgCode,
                forgotPasswordTestData.emptyEmail.employeeId,
                forgotPasswordTestData.emptyEmail.email,
            );
            await expect(forgotPasswordPage.errorMessageSel).toBeVisible({ timeout: 10000 });
        });

        test('Should show error when email format is invalid', async () => {
            await forgotPasswordPage.submitForgotPassword(
                forgotPasswordTestData.invalidEmailFormat.orgCode,
                forgotPasswordTestData.invalidEmailFormat.employeeId,
                forgotPasswordTestData.invalidEmailFormat.email,
            );
            await expect(forgotPasswordPage.errorMessageSel).toBeVisible({ timeout: 10000 });
        });

        test('Should show error dialog when email is unregistered', async () => {
            await forgotPasswordPage.submitForgotPassword(
                forgotPasswordTestData.unregisteredEmail.orgCode,
                forgotPasswordTestData.unregisteredEmail.employeeId,
                forgotPasswordTestData.unregisteredEmail.email,
            );
            await forgotPasswordPage.confirmResetBtnSel.waitFor({ state: 'visible' });
            await forgotPasswordPage.confirmResetBtnSel.click();
            // Wait for confirm dialog to fully close before asserting error dialog
            await forgotPasswordPage.confirmResetBtnSel.waitFor({ state: 'hidden' });
            await expect(forgotPasswordPage.dialogSel).toBeVisible({ timeout: 10000 });
        });
    });

    // ─── Navigation ───────────────────────────────────────────────────────────
    test.describe('Navigation', () => {
        test('Should navigate back to login page when Back button is clicked', async () => {
            await forgotPasswordPage.backBtnSel.click();
            await expect(loginPage.loginBtnSel).toBeVisible({ timeout: 10000 });
        });
    });
});
