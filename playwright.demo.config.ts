import { defineConfig, devices } from '@playwright/test';

/** The live demo (GitHub Pages build): the whole app runs in the browser, under /careconnect/. */
const exe = { executablePath: process.env.CHROMIUM_PATH || undefined };
export default defineConfig({
  testDir: './tests/demo-e2e',
  timeout: 60_000,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:4174', trace: 'retain-on-failure' },
  projects: [
    { name: 'mobile', use: { ...devices['Pixel 7'], launchOptions: exe } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 }, launchOptions: exe } }
  ],
  webServer: {
    command: 'npm run build:demo && npm run preview:demo -- --host 127.0.0.1',
    url: 'http://127.0.0.1:4174/careconnect/',
    reuseExistingServer: false,
    timeout: 120_000
  }
});
