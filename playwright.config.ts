import { defineConfig, devices } from '@playwright/test';

// Tests the built site under the path that GitHub Pages uses. Run `npm run build:pages` first.
const BASE_PATH = '/borrowby';
const PORT = 4173;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL: `http://localhost:${PORT}${BASE_PATH}/`, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'node tools/preview.mjs',
    env: { BASE_PATH, PORT: String(PORT) },
    url: `http://localhost:${PORT}${BASE_PATH}/`,
    reuseExistingServer: !process.env.CI,
  },
});
