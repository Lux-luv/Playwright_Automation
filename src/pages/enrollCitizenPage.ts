import { Locator, Page } from '@playwright/test';

export class EnrollCitizenPage {
    readonly page: Page;

    // Navigation
    readonly populationRegistryMenuSel: Locator;
    readonly enrollCitizenMenuItemSel:  Locator;

    // Photo
    readonly uploadPhotoBtnSel: Locator;

    // Personal info
    readonly firstNameInputSel:  Locator;
    readonly lastNameInputSel:   Locator;
    readonly dobInputSel:        Locator;
    readonly todayBtnSel:        Locator;
    readonly genderDisplaySel:   Locator;  // visible span — click to open gender dropdown
    readonly maleOptionSel:      Locator;
    readonly femaleOptionSel:    Locator;
    readonly phoneInputSel:      Locator;
    readonly phoneVerifyBtnSel:  Locator;

    // Email
    readonly emailInputSel:     Locator;
    readonly emailVerifyBtnSel: Locator;

    // Shared "Confirm" button — OTP modal (phone/email) + supporting document dialog
    readonly confirmBtnSel: Locator;

    // Origin address
    readonly originProvinceSel:     Locator;
    readonly provinceSearchSel:     Locator;
    readonly originCitySel:         Locator;
    readonly originCommuneSel:      Locator;

    // Current address
    readonly currentAddressInputSel: Locator;
    readonly currentProvinceSel: Locator;
    readonly currentCitySel:     Locator;
    readonly currentCommuneSel:  Locator;

    // Supporting document
    readonly addSupportingDocBtnSel: Locator;
    readonly uploadDocBtnSel:        Locator;

    // Main form submit + confirmation modal + final step
    readonly nextBtnSel:   Locator;
    readonly submitBtnSel: Locator;
    readonly cancelBtnSel:  Locator;
    readonly proceedBtnSel: Locator;
    readonly okayBtnSel:    Locator;

    // Error messages
    readonly formErrorSel:  Locator;  // .ant-form-item-explain-error — inline field validation
    readonly messageErrSel: Locator;  // .ant-message-error — global toast errors (e.g. wrong OTP)

    constructor(page: Page) {
        this.page = page;

        this.populationRegistryMenuSel = page.getByRole('menuitem', { name: 'Population Registry' }).locator('span');
        this.enrollCitizenMenuItemSel  = page.getByText('Enroll Citizen');

        this.uploadPhotoBtnSel = page.getByRole('button', { name: 'Upload Photo' });

        this.firstNameInputSel  = page.getByRole('textbox', { name: '* First Name' });
        this.lastNameInputSel   = page.getByRole('textbox', { name: '* Last Name' });
        this.dobInputSel        = page.getByRole('textbox', { name: '* Date of Birth' });
        this.todayBtnSel        = page.getByText('Today');
        this.genderDisplaySel   = page.locator('span.ant-select-selection-item[title="MALE"]');
        this.maleOptionSel      = page.getByTitle('MALE').locator('.ant-select-item-option-content');
        this.femaleOptionSel    = page.getByTitle('FEMALE').locator('.ant-select-item-option-content');
        this.phoneInputSel      = page.getByRole('textbox', { name: 'ID Photo* Phone Number' });
        this.phoneVerifyBtnSel  = page.getByRole('button', { name: 'Verify' }).first();

        this.emailInputSel     = page.getByRole('textbox', { name: 'Email' });
        // After phone is verified its button is gone — email Verify becomes the first (and only) one
        this.emailVerifyBtnSel = page.getByRole('button', { name: 'Verify' }).first();

        this.confirmBtnSel = page.getByRole('button', { name: 'Confirm' });

        this.originProvinceSel     = page.locator('#create-user_provinceId');
        this.provinceSearchSel     = page.getByRole('textbox', { name: 'Search province...' });
        this.originCitySel         = page.locator('#create-user_cityId');
        this.originCommuneSel      = page.locator('#create-user_communeId');
        
        this.currentAddressInputSel = page.getByRole('textbox', { name: '* Address' });
        this.currentProvinceSel = page.locator('#create-user_currentProvinceId');
        this.currentCitySel     = page.locator('#create-user_currentCityId');
        this.currentCommuneSel  = page.locator('#create-user_currentCommuneId');

        this.addSupportingDocBtnSel = page.getByRole('button', { name: 'upload Upload Supporting' });
        this.uploadDocBtnSel        = page.getByRole('button', { name: 'upload Upload', exact: true });

        this.nextBtnSel   = page.getByRole('button', { name: 'Next' });
        this.submitBtnSel = page.getByRole('button', { name: 'Submit' });
        this.cancelBtnSel  = page.getByRole('button', { name: 'Cancel' });
        this.proceedBtnSel = page.getByRole('button', { name: 'Proceed' });
        this.okayBtnSel    = page.getByRole('button', { name: 'Okay' });

        this.formErrorSel  = page.locator('.ant-form-item-explain-error').first();
        this.messageErrSel = page.locator('.ant-message-error').first();
    }

    async navigateToEnrollCitizen(): Promise<void> {
        await this.populationRegistryMenuSel.click();
        await this.enrollCitizenMenuItemSel.click();
    }

    async uploadPhoto(filePath: string): Promise<void> {
        const [fileChooser] = await Promise.all([
            this.page.waitForEvent('filechooser'),
            this.uploadPhotoBtnSel.click(),
        ]);
        await fileChooser.setFiles(filePath);
    }

    async fillPersonalInfo(
        firstName: string,
        lastName: string,
        gender: 'MALE' | 'FEMALE',
        phone: string,
    ): Promise<void> {
        await this.firstNameInputSel.fill(firstName);
        await this.lastNameInputSel.fill(lastName);
        await this.dobInputSel.click();
        await this.todayBtnSel.click();
        await this.genderDisplaySel.click();
        if (gender === 'MALE') {
            await this.maleOptionSel.click();
        } else {
            await this.femaleOptionSel.click();
        }
        await this.phoneInputSel.fill(phone);
    }

    async fillOtp(otpCode: string): Promise<void> {
        const firstInput = this.page.getByRole('textbox', { name: 'Please enter OTP character 1' });
        await firstInput.waitFor({ state: 'visible' });
        for (let i = 0; i < otpCode.length; i++) {
            await this.page
                .getByRole('textbox', { name: `Please enter OTP character ${i + 1}` })
                .fill(otpCode[i]);
        }
        await this.confirmBtnSel.click();
        // Wait for OTP modal to fully close before continuing
        await this.page.locator('.ant-modal-wrap').waitFor({ state: 'hidden' });
    }

    async enterWrongOtp(wrongOtp: string): Promise<void> {
        const firstInput = this.page.getByRole('textbox', { name: 'Please enter OTP character 1' });
        await firstInput.waitFor({ state: 'visible' });
        for (let i = 0; i < wrongOtp.length; i++) {
            await this.page
                .getByRole('textbox', { name: `Please enter OTP character ${i + 1}` })
                .fill(wrongOtp[i]);
        }
        await this.confirmBtnSel.click();
    }

    async verifyPhone(otpCode: string): Promise<void> {
        await this.phoneVerifyBtnSel.click();
        await this.fillOtp(otpCode);
    }

    async fillAndVerifyEmail(email: string, otpCode: string): Promise<void> {
        await this.emailInputSel.fill(email);
        await this.emailVerifyBtnSel.click();
        await this.fillOtp(otpCode);
    }

    async fillOriginAddress(
        province: string,
        provinceSearch: string,
        city: string,
        commune: string,
    ): Promise<void> {
        await this.originProvinceSel.click();
        await this.provinceSearchSel.fill(provinceSearch);
        await this.page.getByText(province).click();
        await this.originCitySel.click();
        await this.page.getByText(city, { exact: true }).click();
        await this.originCommuneSel.click();
        await this.page.getByText(commune).click();
    }

    async fillCurrentAddress(
        address: string,
        province: string,
        provinceSearch: string,
        city: string,
    ): Promise<void> {
        await this.currentAddressInputSel.fill(address);
        await this.currentProvinceSel.click();
        await this.currentProvinceSel.pressSequentially(provinceSearch, { delay: 100 });
        await this.page.locator('.ant-select-dropdown:visible .ant-select-item-option-content', { hasText: new RegExp(`^${province}$`) }).first().click();
        await this.currentCitySel.click();
        await this.page.locator('.ant-select-dropdown:visible .ant-select-item-option-content', { hasText: new RegExp(`^${city}$`) }).first().click();
        await this.currentCommuneSel.scrollIntoViewIfNeeded();
        await this.currentCommuneSel.click();
        await this.page.keyboard.press('ArrowDown');
        await this.page.keyboard.press('Enter');
    }

    async addSupportingDocument(docType: string, filePath: string): Promise<void> {
        await this.addSupportingDocBtnSel.click();
        await this.page.locator('.ant-modal-content .ant-select-selector').click();
        await this.page.locator('.ant-select-dropdown:visible .ant-select-item-option-content', { hasText: new RegExp(`^${docType}$`) }).click();
        const [fileChooser] = await Promise.all([
            this.page.waitForEvent('filechooser'),
            this.uploadDocBtnSel.click(),
        ]);
        await fileChooser.setFiles(filePath);
        await this.confirmBtnSel.click();
        await this.page.locator('.ant-modal-wrap').last().waitFor({ state: 'hidden' });
    }

    async submit(): Promise<void> {
        // Step 1 → Step 2 (Review Submission)
        await this.page.evaluate('window.scrollTo(0, 0)');
        await this.page.waitForSelector('button:has-text("Submit"):not([disabled]):not(.ant-btn-disabled)', { timeout: 30000 });
        await this.submitBtnSel.click();

        // Step 2 → Step 3
        await this.page.waitForSelector('text=Review Submission', { timeout: 30000 });
        await this.submitBtnSel.click();

        // Step 3: Proceed → Submit
        await this.proceedBtnSel.click();
        await this.page.waitForSelector('button:has-text("Submit"):not([disabled]):not(.ant-btn-disabled)', { timeout: 30000 });
        await this.submitBtnSel.click();
    }
}
