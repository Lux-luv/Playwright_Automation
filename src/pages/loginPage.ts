import { Locator, Page } from '@playwright/test';
import { BASE_URL } from '../utils/utils';
import { ROUTES } from '../config/routes';

export class LoginPage {
    readonly page: Page;
    readonly orgCodeInputSel: Locator;   // plain text input for org code
    readonly stationSelectSel: Locator;  // combobox — appears after org code is entered
    readonly stationOptionSel: Locator;  // first option in station dropdown
    readonly emailInputSel: Locator;
    readonly passwordInputSel: Locator;
    readonly loginBtnSel: Locator;
    readonly errorMessageSel: Locator;
    readonly dialogSel: Locator;
    readonly dialogMessageSel: Locator;
    readonly dialogOkBtnSel: Locator;
    readonly notificationSel: Locator;
    readonly forgotPasswordLinkSel: Locator;

    constructor(page: Page) {
        this.page = page;
        this.orgCodeInputSel  = page.locator('#login_code');
        this.stationSelectSel = page.locator('#login_stationId');
        this.stationOptionSel = page.locator('.ant-select-item').first();
        this.emailInputSel    = page.locator('#login_email');
        this.passwordInputSel = page.locator('#login_password');
        this.loginBtnSel      = page.getByRole('button', { name: 'Log in' });
        this.errorMessageSel  = page.locator('.ant-form-item-explain-error');
        // Server-side error dialog
        this.dialogSel        = page.getByRole('dialog');
        this.dialogMessageSel = page.getByRole('dialog').locator('p').last();
        this.dialogOkBtnSel   = page.getByRole('button', { name: 'Okay' });
        // Ant Design notification toast (used for server errors like wrong password)
        this.notificationSel  = page.locator('.ant-message-error, .ant-notification-notice-error');
        // Forgot password link on login page
        this.forgotPasswordLinkSel = page.getByRole('link', { name: 'Forgot Password?' });
    }

    async goLoginPage(): Promise<void> {
        await this.page.goto(BASE_URL + ROUTES.login);
    }

    async submitCredentials(orgCode: string, email: string, password: string): Promise<void> {
        // Step 1: enter org code
        await this.orgCodeInputSel.fill(orgCode);
        // Step 2: click station combobox to open the dropdown
        await this.stationSelectSel.click();
        await this.stationOptionSel.waitFor({ state: 'visible' });
        // force: true — dropdown item is visible but may still be animating; skip stability check
        await this.stationOptionSel.click({ force: true });
        // Step 3: fill credentials and submit
        await this.emailInputSel.fill(email);
        await this.passwordInputSel.fill(password);
        await this.loginBtnSel.click();
    }

    async getErrorMessage(): Promise<string | null> {
        return this.errorMessageSel.textContent();
    }
}
