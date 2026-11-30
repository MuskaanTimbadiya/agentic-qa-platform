// @ts-check
import { defineConfig, devices } from '@playwright/test';
import fs from 'fs';

// Auto-load .env configuration if present
if (fs.existsSync('.env')) {
  try {
    process.loadEnvFile?.('.env');
  } catch {}
}

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 1,
  workers: process.env.CI ? 1 : 1,
  reporter: [
    ['list'],
    ['./reporters/custom-reporter.js', { outputFile: 'reports/index.html' }],
    ...(process.env.CI ? [['github'], ['junit', { outputFile: 'results.xml' }]] : []),
  ],
  timeout: 60000,
  use: {
    headless: !!process.env.CI,
    trace: 'retain-on-failure',
    screenshot: 'on',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],
});