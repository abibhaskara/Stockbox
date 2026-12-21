import { defineConfig, devices } from '@playwright/test';

const PORT = 3100;

// Runs against the production build: `pnpm build` first (CI does), then `playwright test`.
export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  // Reduced motion: axe must not sample colors halfway through a theme transition.
  use: { baseURL: `http://localhost:${PORT}`, reducedMotion: 'reduce' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    {
      command: `pnpm exec next start -p ${PORT}`,
      url: `http://localhost:${PORT}/design`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
    // Sign-in runs against the emulators and a stand-in for Google's own pages.
    {
      command: 'node functions/test/fake-google.mjs',
      cwd: '../..',
      url: 'http://127.0.0.1:9190/health',
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'firebase emulators:start --project demo-stockbox --only auth,firestore,functions',
      cwd: '../..',
      env: { APP_ORIGIN: `http://localhost:${PORT}` },
      url: 'http://127.0.0.1:5001/demo-stockbox/asia-southeast2/health',
      reuseExistingServer: !process.env.CI,
      timeout: 90_000,
      // Lets the emulators stop their Java process.
      gracefulShutdown: { signal: 'SIGINT', timeout: 10_000 },
    },
  ],
});
