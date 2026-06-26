import { test, expect } from '@playwright/test';
import { BASE_URL, ORG_ID, STATION_ID } from '../utils/utils';
import { ROUTES, dynamicRoutes } from '../config/routes';

function check403(page: import('@playwright/test').Page): () => string[] {
    const forbidden: string[] = [];
    page.on('response', res => {
        if (res.status() === 403) forbidden.push(res.url());
    });
    return () => forbidden;
}

async function assertPageAccessible(
    page: import('@playwright/test').Page,
    url: string,
    name: string,
    getForbidden: () => string[],
): Promise<void> {
    await page.goto(url);
    await page.waitForLoadState('networkidle');

    expect(
        getForbidden(),
        `Permission denied on ${name} — 403 detected on:\n${getForbidden().join('\n')}`,
    ).toHaveLength(0);

    expect(
        page.url(),
        `Navigation failed for ${name} — redirected away from expected URL`,
    ).toContain(new URL(url).pathname);

    // Verify the page actually rendered (SPA can stay on the URL but show nothing)
    await expect(
        page.getByText('Log Out'),
        `Page did not render on ${name} — sidebar not visible (route may not exist)`,
    ).toBeVisible();

    // Catch client-side 403 — app renders an access-denied UI without any HTTP 403 response
    await expect(
        page.locator('.ant-result-403'),
        `Access denied on ${name} — app shows 403 "not authorized" page`,
    ).not.toBeVisible();
}

test.describe('Access — permission check on all pages', () => {

    const staticPages = [
        { name: 'Query Citizen',   route: ROUTES.queryCitizen   },
        { name: 'Enroll Citizen',  route: ROUTES.enrollCitizen  },
        { name: 'Enroll Via CENI', route: ROUTES.enrollViaCeni  },
        { name: 'Staff List',      route: ROUTES.staffList      },
        { name: 'Role List',       route: ROUTES.roleList       },
    ];

    for (const { name, route } of staticPages) {
        test(`Should have permission to access ${name} after login`, async ({ page }) => {
            const getForbidden = check403(page);
            await assertPageAccessible(page, BASE_URL + route, name, getForbidden);
        });
    }

    test('Should have permission to access Organization List after login', async ({ page }) => {
        test.skip(!ORG_ID, 'ORG_ID not set in env — add it to .env.stag / .env.uat');
        const getForbidden = check403(page);
        await assertPageAccessible(
            page,
            BASE_URL + dynamicRoutes.organizationList(ORG_ID),
            'Organization List',
            getForbidden,
        );
    });

    test('Should have permission to access Station List after login', async ({ page }) => {
        test.skip(!STATION_ID, 'STATION_ID not set in env — add it to .env.stag / .env.uat');
        const getForbidden = check403(page);
        await assertPageAccessible(
            page,
            BASE_URL + dynamicRoutes.stationList(STATION_ID),
            'Station List',
            getForbidden,
        );
    });

});
