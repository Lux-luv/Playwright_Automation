import { test, expect } from '@playwright/test';
import { EnrollCitizenPage } from '../pages/enrollCitizenPage';
import { BASE_URL, OTP_CODE } from '../utils/utils';
import { ROUTES } from '../config/routes';
import { generateEnrollCitizenData, invalidEnrollData } from '../../test-data/enrollCitizen.data';

test.describe('Enroll Citizen @stag', () => {
    // Serial: tests share the same server session; parallel OTP flows from the same
    // session cookie interfere with each other on the backend.
    test.describe.configure({ mode: 'serial' });
    let enrollPage: EnrollCitizenPage;

    // ─── Access ───────────────────────────────────────────────────────────────
    test.describe('Access', () => {
        test('Should have permission to access Enroll Citizen after login', async ({ page }) => {
            const forbidden: string[] = [];
            page.on('response', res => {
                if (res.status() === 403) forbidden.push(res.url());
            });

            await page.goto(BASE_URL + ROUTES.enrollCitizen);
            await page.waitForLoadState('networkidle');

            expect(
                forbidden,
                `Permission denied after login — 403 detected on:\n${forbidden.join('\n')}`,
            ).toHaveLength(0);
        });
    });

    // ─── Happy Path ───────────────────────────────────────────────────────────
    test.describe('Happy Path', () => {
        test.beforeEach(async ({ page }) => {
            enrollPage = new EnrollCitizenPage(page);
            await page.goto(BASE_URL + ROUTES.enrollCitizen);
            await page.waitForLoadState('networkidle');
        });

        test('Should successfully enroll a new citizen', async ({ page }) => {
            test.slow();
            const data = generateEnrollCitizenData();

            await enrollPage.uploadPhoto(data.photoPath);
            await enrollPage.fillPersonalInfo(data.firstName, data.lastName, data.gender, data.phone);
            await enrollPage.verifyPhone(OTP_CODE);
            await enrollPage.fillAndVerifyEmail(data.email, OTP_CODE);
            await enrollPage.fillOriginAddress(
                data.originProvince,
                data.originProvinceSearch,
                data.originCity,
                data.originCommune,
            );
            await enrollPage.fillCurrentAddress(
                data.currentAddress,
                data.currentProvince,
                data.currentProvinceSearch,
                data.currentCity,
            );
            await enrollPage.addSupportingDocument(data.docType, data.docPath);
            await enrollPage.submit();

            await expect(page).toHaveURL(new RegExp(ROUTES.enrollCitizen));
        });
    });

    // ─── Validation ───────────────────────────────────────────────────────────
    test.describe('Validation', () => {
        test.beforeEach(async ({ page }) => {
            enrollPage = new EnrollCitizenPage(page);
            await page.goto(BASE_URL + ROUTES.enrollCitizen);
            await page.waitForLoadState('networkidle');
        });

        // Required fields
        test.describe('Required Fields', () => {
            test('Should show validation errors when submitting empty form', async () => {
                await enrollPage.submitBtnSel.click();
                await expect(enrollPage.formErrorSel).toBeVisible();
            });

            test('Should show validation errors when submitting without first name', async () => {
                const data = generateEnrollCitizenData();
                await enrollPage.lastNameInputSel.fill(data.lastName);
                await enrollPage.submitBtnSel.click();
                await expect(enrollPage.formErrorSel).toBeVisible();
            });

            test('Should show validation errors when submitting without last name', async () => {
                const data = generateEnrollCitizenData();
                await enrollPage.firstNameInputSel.fill(data.firstName);
                await enrollPage.submitBtnSel.click();
                await expect(enrollPage.formErrorSel).toBeVisible();
            });
        });

        // OTP
        test.describe('OTP', () => {
            test('Should show error when entering wrong phone OTP', async () => {
                const data = generateEnrollCitizenData();
                await enrollPage.phoneInputSel.fill(data.phone);
                await enrollPage.phoneVerifyBtnSel.click();
                await enrollPage.enterWrongOtp(invalidEnrollData.wrongOtp);
                await expect(enrollPage.messageErrSel).toBeVisible();
            });

            test('Should show error when entering wrong email OTP', async () => {
                const data = generateEnrollCitizenData();
                await enrollPage.phoneInputSel.fill(data.phone);
                await enrollPage.verifyPhone(OTP_CODE);
                await enrollPage.emailInputSel.fill(data.email);
                await enrollPage.emailVerifyBtnSel.click();
                await enrollPage.enterWrongOtp(invalidEnrollData.wrongOtp);
                await expect(enrollPage.messageErrSel).toBeVisible();
            });
        });

        // Field format
        test.describe('Field Format', () => {
            test('Should show error for invalid phone format', async () => {
                await enrollPage.phoneInputSel.fill(invalidEnrollData.phone.invalidFormat);
                await enrollPage.phoneInputSel.blur();
                await expect(enrollPage.formErrorSel).toBeVisible();
            });

            test('Should show error for invalid email format', async () => {
                const data = generateEnrollCitizenData();
                await enrollPage.phoneInputSel.fill(data.phone);
                await enrollPage.verifyPhone(OTP_CODE);
                await enrollPage.emailInputSel.fill(invalidEnrollData.email.invalidFormat);
                await enrollPage.emailInputSel.blur();
                await expect(enrollPage.formErrorSel).toBeVisible();
            });
        });
    });
});
