import { defineConfig, devices } from '@playwright/test';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

const geoFile = path.join(__dirname, '.geo.json');
const geo: { lat: number; lon: number } = fs.existsSync(geoFile)
    ? JSON.parse(fs.readFileSync(geoFile, 'utf8'))
    : { lat: 10.773, lon: 106.698 };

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
    ['html', { outputFolder: reportFolder, open: 'always' }],
  ],
  use: {
    headless: false,
    viewport: { width: 1920, height: 1080 },
    storageState: `playwright/.auth/user-${env}.json`,
    trace: 'on-first-retry',
    screenshot: 'on',
    video: 'on',
    permissions: ['geolocation'],
    geolocation: { latitude: geo.lat, longitude: geo.lon },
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
  ],
});
