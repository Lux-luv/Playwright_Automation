import { Locator, Page } from '@playwright/test';

export class ForgotPasswordPage {
    readonly page: Page;
    readonly orgCodeInputSel: Locator;
    readonly employeeIdInputSel: Locator;
    readonly emailInputSel: Locator;
    readonly submitBtnSel: Locator;
    readonly confirmResetBtnSel: Locator;
    readonly dialogOkBtnSel: Locator;
    readonly dialogSel: Locator;
    readonly errorMessageSel: Locator;
    readonly requestSubmittedSel: Locator;
    readonly backBtnSel: Locator;

    constructor(page: Page) {
        this.page = page;
        this.orgCodeInputSel      = page.getByRole('textbox', { name: 'Enter Organization Code' });
        this.employeeIdInputSel   = page.getByRole('textbox', { name: 'Enter Employee ID' });
        this.emailInputSel        = page.getByRole('textbox', { name: 'Enter Registered Email' });
        this.submitBtnSel         = page.getByRole('button', { name: 'Submit' });
        this.confirmResetBtnSel   = page.getByRole('button', { name: 'Confirm Reset' });
        this.dialogOkBtnSel       = page.getByRole('button', { name: 'Okay' });
        this.dialogSel            = page.getByRole('dialog');
        this.errorMessageSel      = page.locator('.ant-form-item-explain-error');
        // Success state — shown after password reset is submitted
        this.requestSubmittedSel  = page.getByText('Request Submitted');
        this.backBtnSel           = page.getByRole('button', { name: 'Back' });
    }

    async submitForgotPassword(orgCode: string, employeeId: string, email: string): Promise<void> {
        await this.orgCodeInputSel.fill(orgCode);
        await this.employeeIdInputSel.fill(employeeId);
        await this.emailInputSel.fill(email);
        await this.submitBtnSel.waitFor({ state: 'visible' });
        await this.submitBtnSel.click({ force: true });
    }
}
