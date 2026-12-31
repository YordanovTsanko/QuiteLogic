import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

/**
 * Два режима:
 *  - по подразбиране: production build + Node сървър (SSR, CSP, security headers) без база данни;
 *    API заявките от браузъра се обслужват от mock (e2e/fixtures/mock-api.ts);
 *  - E2E_FULL=1: реален сървър (SERVE_CLIENT=true) с MongoDB от server/.env → пълен сценарий.
 */
const FULL = process.env.E2E_FULL === '1';
const PORT = FULL ? 5055 : 4173;
const chrome =
  process.env.CHROME_PATH ?? (existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);

/** Без UTF-8 език Chrome под Linux заменя имената на кирилица при изтегляне с „download“. */
const utf8 = { ...process.env, LC_ALL: 'C.UTF-8' } as Record<string, string>;

export default defineConfig({
  testDir: '.',
  testMatch: FULL ? ['full-stack.spec.ts'] : ['public.spec.ts', 'admin.spec.ts', 'responsive.spec.ts'],
  outputDir: './test-results',
  fullyParallel: !FULL,
  retries: process.env.CI ? 1 : 0,
  workers: FULL ? 1 : undefined,
  reporter: [['list'], ['html', { outputFolder: './report', open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'bg-BG',
    timezoneId: 'Europe/Sofia',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: chrome ? { executablePath: chrome, env: utf8 } : {},
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        ...(chrome ? { launchOptions: { executablePath: chrome, env: utf8 } } : {}),
      },
    },
  ],
  webServer: FULL
    ? {
        command:
          'npm run build -w client && npm run build -w server && SERVE_CLIENT=true PORT=5055 APP_URL=http://localhost:5055 node --env-file-if-exists=server/.env server/dist/server.js',
        cwd: '..',
        url: `http://localhost:${PORT}/healthz`,
        timeout: 240_000,
        reuseExistingServer: !process.env.CI,
      }
    : {
        command:
          'npm run build -w client && npm run build -w server && SERVE_CLIENT=true PORT=4173 APP_URL=http://localhost:4173 MONGODB_URI= LOG_LEVEL=warn node server/dist/server.js',
        cwd: '..',
        url: `http://localhost:${PORT}`,
        timeout: 240_000,
        reuseExistingServer: !process.env.CI,
      },
});
