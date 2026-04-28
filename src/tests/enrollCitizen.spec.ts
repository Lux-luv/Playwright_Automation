import { test, expect } from '@playwright/test';
import { EnrollCitizenPage } from '../pages/enrollCitizenPage';
import { BASE_URL, OTP_CODE } from '../utils/utils';
import { ROUTES } from '../config/routes';
import { validEnrollCitizen } from '../../test-data/enrollCitizen.data';

test.describe('Enroll Citizen @stag', () => {
    test.use({
        geolocation: { latitude: 11.598, longitude: 109.017 },
    });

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

            await enrollPage.uploadPhoto(validEnrollCitizen.photoPath);
            await enrollPage.fillPersonalInfo(
                validEnrollCitizen.firstName,
                validEnrollCitizen.lastName,
                validEnrollCitizen.gender,
                validEnrollCitizen.phone,
            );
            await enrollPage.verifyPhone(OTP_CODE);
            await enrollPage.fillAndVerifyEmail(validEnrollCitizen.email, OTP_CODE);
            await enrollPage.fillOriginAddress(
                validEnrollCitizen.originProvince,
                validEnrollCitizen.originProvinceSearch,
                validEnrollCitizen.originCity,
                validEnrollCitizen.originCommune,
                validEnrollCitizen.originAddress,
            );
            await enrollPage.fillCurrentAddress(
                validEnrollCitizen.currentProvince,
                validEnrollCitizen.currentCity,
            );
            await enrollPage.addSupportingDocument(
                validEnrollCitizen.docType,
                validEnrollCitizen.docPath,
            );
            await enrollPage.submit();

            await expect(page).toHaveURL(new RegExp(ROUTES.enrollCitizen));
        });
    });
});
