import { defineConfig, devices } from '@playwright/test';

const isWindows = process.platform === 'win32';
const devCommand = isWindows ? 'npm.cmd run dev' : 'npm run dev';

// Point the suite at an already-running server with E2E_BASE_URL (used to
// verify the production build that Vercel serves, rather than the dev server).
const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:5173';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  timeout: 45_000,
  expect: { timeout: 10_000 },

  use: {
    baseURL,
    // The suite runs the application the way a reader who has asked for less
    // motion sees it. The application honours that preference, which makes
    // every frame deterministic without freezing anything by hand.
    reducedMotion: 'reduce',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'off',
    locale: 'en-US',
    timezoneId: 'UTC',
  },

  projects: [
    {
      name: 'desktop-chrome',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      // Explicit viewport + deviceScaleFactor 1: the device descriptors vary
      // their pixel ratio between Playwright releases, which silently changes
      // the size of the captured screenshots.
      name: 'mobile-chrome',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 1,
        isMobile: true,
        hasTouch: true,
      },
    },
  ],

  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: devCommand,
        url: 'http://localhost:5173',
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});
