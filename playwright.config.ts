import { defineConfig, devices } from '@playwright/test';
import { cucumberReporter, defineBddProject } from 'playwright-bdd';

const steps = ['tests/bdd/support/fixtures.ts', 'tests/bdd/steps/*.ts'];
const features = 'tests/bdd/features/**/*.feature';
const chrome = process.env.CHROME ? { launchOptions: { executablePath: process.env.CHROME } } : {};
const phone = { ...devices['Pixel 7'], locale: 'en-IN', timezoneId: 'Asia/Kolkata', ...chrome };
const project = (name: string, tags: string) => defineBddProject({ name, features, steps, tags });

export default defineConfig({
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0, // a scenario that needs its retry is reported as flaky
  workers: process.env.CI ? 4 : undefined,
  timeout: 60_000,
  expect: { timeout: 12_000 },
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    cucumberReporter('html', { outputFile: 'reports/cucumber.html', externalAttachments: true }),
    ['junit', { outputFile: 'reports/junit.xml' }],
  ],
  use: { trace: 'retain-on-failure', screenshot: 'only-on-failure', serviceWorkers: 'block' },
  webServer: process.env.SITE_URL ? undefined : { command: 'node tests/bdd/support/server.mjs', url: 'http://127.0.0.1:8123/health', reuseExistingServer: !process.env.CI },
  projects: [
    { ...project('practice', '@practice'), use: phone },
    { ...project('live', '@live'), use: phone }, //            needs the Firebase emulator
    { ...project('rules', '@rules') }, //                      needs the Firebase emulator
    { ...project('build', '@build') },
    { ...project('iphone', '@iphone'), use: { ...devices['iPhone 14'], locale: 'en-IN', timezoneId: 'Asia/Kolkata' } },
    { ...project('android', '@android'), workers: 1, retries: 0, timeout: 60_000 * (Number(process.env.IDLE_MINUTES || 5) + 8), use: phone }, // needs an Android emulator too
    { ...project('deployed', '@deployed'), use: phone }, //    needs SITE_URL; only looks, never orders
  ],
});
