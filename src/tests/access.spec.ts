import { test, expect } from '@playwright/test';
import { BASE_URL, ORG_ID, STATION_ID } from '../utils/utils';
import { ROUTES, dynamicRoutes } from '../config/routes';

test.describe('Access — 403 check on all pages', () => {

    const staticPages = [
        { name: 'Query Citizen',   route: ROUTES.queryCitizen   },
        { name: 'Enroll Citizen',  route: ROUTES.enrollCitizen  },
        { name: 'Enroll Via CENI', route: ROUTES.enrollViaCeni  },
        { name: 'Staff List',      route: ROUTES.staffList      },
        { name: 'Staff Enroll',    route: ROUTES.staffEnroll    },
    ];

    for (const { name, route } of staticPages) {
        test(`Should have permission to access ${name} after login`, async ({ page }) => {
            const forbidden: string[] = [];
            page.on('response', res => {
                if (res.status() === 403) forbidden.push(res.url());
            });

            await page.goto(BASE_URL + route);
            await page.waitForLoadState('networkidle');

            expect(
                forbidden,
                `Permission denied on ${name} — 403 detected on:\n${forbidden.join('\n')}`,
            ).toHaveLength(0);
        });
    }

    test('Should have permission to access Organization List after login', async ({ page }) => {
        test.skip(!ORG_ID, 'ORG_ID not set in env — add it to .env.stag / .env.uat');

        const forbidden: string[] = [];
        page.on('response', res => {
            if (res.status() === 403) forbidden.push(res.url());
        });

        await page.goto(BASE_URL + dynamicRoutes.organizationList(ORG_ID));
        await page.waitForLoadState('networkidle');

        expect(
            forbidden,
            `Permission denied on Organization List — 403 detected on:\n${forbidden.join('\n')}`,
        ).toHaveLength(0);
    });

    test('Should have permission to access Station List after login', async ({ page }) => {
        test.skip(!STATION_ID, 'STATION_ID not set in env — add it to .env.stag / .env.uat');

        const forbidden: string[] = [];
        page.on('response', res => {
            if (res.status() === 403) forbidden.push(res.url());
        });

        await page.goto(BASE_URL + dynamicRoutes.stationList(STATION_ID));
        await page.waitForLoadState('networkidle');

        expect(
            forbidden,
            `Permission denied on Station List — 403 detected on:\n${forbidden.join('\n')}`,
        ).toHaveLength(0);
    });

});
