// @ts-check
import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://127.0.0.1:8765';
const includeWebKit = Boolean(process.env.CI) || process.env.PLAYWRIGHT_WEBKIT === '1';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report/rimba' }],
  ],
  use: {
    baseURL,
    trace: process.env.CI ? 'off' : 'retain-on-failure',
    screenshot: process.env.CI ? 'off' : 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    // Run "npx playwright install --with-deps webkit" before opting in locally.
    ...(includeWebKit ? [{ name: 'webkit', use: { ...devices['Desktop Safari'] } }] : []),
  ],
  webServer: {
    command: 'bash e2e/serve.sh',
    url: `${baseURL}/up`,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 },
  },
});
