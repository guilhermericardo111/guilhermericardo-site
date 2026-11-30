import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests',
  use: { baseURL: 'http://localhost:4321', launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined } },
  webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4321/en/', reuseExistingServer: true, timeout: 120000 },
});
