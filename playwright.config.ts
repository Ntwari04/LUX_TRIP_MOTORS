import { defineConfig, devices } from '@playwright/test';

const FRONTEND_PORT = 3000;
const ADMIN_PORT = 3001;
const FRONTEND_URL = `http://localhost:${FRONTEND_PORT}`;
const ADMIN_URL = `http://localhost:${ADMIN_PORT}`;

// Smoke-level end-to-end config: runs against the production build of each
// Next.js app (frontend + admin) started via `next start`, not `next dev`,
// so CI exercises the same artifact that gets deployed.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'frontend',
      testMatch: /frontend\/.*\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], baseURL: FRONTEND_URL },
    },
    {
      name: 'admin',
      testMatch: /admin\/.*\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], baseURL: ADMIN_URL },
    },
  ],
  // Both apps must already be built (`pnpm build`) before this config is used —
  // these commands only start the pre-built output, they don't build it.
  webServer: [
    {
      command: 'pnpm --filter frontend start',
      url: FRONTEND_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: 'pnpm --filter admin start',
      url: `${ADMIN_URL}/login`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
