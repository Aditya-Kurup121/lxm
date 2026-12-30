import { defineConfig } from '@playwright/test';
const gpu = { args: ['--ignore-gpu-blocklist', '--enable-gpu'] };
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  workers: 3,
  timeout: 40_000,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4330', launchOptions: gpu, trace: 'off' },
  webServer: { command: 'npx astro preview --port 4330 --host 127.0.0.1', url: 'http://127.0.0.1:4330', reuseExistingServer: true },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'tablet', use: { viewport: { width: 820, height: 1180 }, hasTouch: true } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
  ],
});
