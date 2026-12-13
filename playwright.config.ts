import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 45000,
  fullyParallel: false,
  use: { baseURL: process.env.TEST_BASE_URL || 'http://localhost:3000', headless: true },
  reporter: 'list',
  webServer: process.env.TEST_BASE_URL
    ? undefined
    : {
        command: process.env.CI ? 'npm run start -- --port 3000' : 'npm run dev -- --port 3000',
        env: { PLAYLIST_AUTO_SYNC: 'false' },
        url: 'http://localhost:3000',
        reuseExistingServer: !process.env.CI,
        timeout: 120000,
      },
});
