import { Locator, Page } from '@playwright/test';

export class OtpPage {
    readonly page: Page;
    readonly otpInputSel: Locator;
    readonly continueBtnSel: Locator;
    readonly dialogSel: Locator;
    readonly dialogMessageSel: Locator;
    readonly dialogOkBtnSel: Locator;
    readonly resendOtpSel: Locator;

    constructor(page: Page) {
        this.page = page;
        this.otpInputSel = page.locator('input[placeholder="-"]');
        this.continueBtnSel = page.locator('button.primaryButton');
        // Server-side error dialog (e.g. invalid OTP popup)
        this.dialogSel = page.getByRole('dialog');
        this.dialogMessageSel = page.getByRole('dialog').locator('p').last();
        this.dialogOkBtnSel = page.getByRole('button', { name: 'Okay' });
        // Resend link — appears when OTP timer reaches 00:00
        this.resendOtpSel = page.getByText(/Re-send OTP/);
    }

    async waitForOtpPage(): Promise<void> {
        await this.otpInputSel.first().waitFor({ state: 'visible' });
    }

    async inputOTP(otpCode: string): Promise<void> {
        const otpInputCount = await this.otpInputSel.count();

        if (otpInputCount > 0 && otpCode.length === otpInputCount) {
            console.log(`Enter OTP: ${otpCode}`);
            for (let i = 0; i < otpCode.length; i++) {
                await this.otpInputSel.nth(i).fill(otpCode.charAt(i));
            }
            await this.page.waitForTimeout(500);
        } else {
            throw new Error(
                `OTP code length (${otpCode.length}) does not match the number of input fields (${otpInputCount}).`
            );
        }
    }

    async submitOTP(): Promise<void> {
        await this.continueBtnSel.click();
    }
}
