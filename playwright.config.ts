import { defineConfig, devices } from '@playwright/test';
import * as dotenv from 'dotenv';

const env = process.env.ENV ?? 'stag';
dotenv.config({ path: `.env.${env}` });

const reportName = process.env.REPORT_NAME ?? 'test';
const datetime = process.env.REPORT_TS ?? (() => {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
})();
const reportFolder = `playwright-report/${reportName}-${env}-${datetime}`;

export default defineConfig({
  testDir: './src/tests',
  globalSetup: './src/tests/global-setup',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['list'],
    ['html', { outputFolder: reportFolder, open: 'never' }],
  ],
  use: {
    headless: false,
    viewport: { width: 1920, height: 1080 },
    storageState: `playwright/.auth/user-${env}.json`,
    trace: 'on-first-retry',
    screenshot: 'on',
    video: 'on',
    permissions: ['geolocation'],
    geolocation: { latitude: 10.762622, longitude: 106.660172 },
    extraHTTPHeaders: {
      ...(process.env.RECAPTCHA_TOKEN && { 'recaptcha-token': process.env.RECAPTCHA_TOKEN }),
    },
  },

  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
      },
    },
    // Firefox disabled — Cloudflare Turnstile blocks page load on Firefox
    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },
  ],
});
