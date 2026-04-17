import { test, expect } from '@playwright/test';
import { BASE_URL } from '../utils/utils';
import { ROUTES } from '../config/routes';

test.describe('Query Citizen @stag', () => {

    // ─── Permission Gate ──────────────────────────────────────────────────────
    // Uses saved session from global-setup — no login needed.
    // This test must pass before any Query Citizen test cases can be written.
    test.describe('Access', () => {
        test('Should have permission to access Query Citizen after login', async ({ page }) => {
            const forbidden: string[] = [];
            page.on('response', res => {
                if (res.status() === 403) forbidden.push(res.url());
            });

            await page.goto(BASE_URL + ROUTES.queryCitizen);
            await page.waitForLoadState('networkidle');

            expect(
                forbidden,
                `Permission denied after login — 403 detected on:\n${forbidden.join('\n')}`,
            ).toHaveLength(0);
        });
    });

});
