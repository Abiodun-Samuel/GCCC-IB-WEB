import { defineConfig, devices } from '@playwright/test';

// Full-stack journeys: the real API (PHP's built-in server) against a throwaway
// database, and the built web app. How to run it: docs/setup.md. Only browsers already
// on the machine are used; never run `playwright install` for this project.

const API_PORT = 8001;
/** The API the journeys use (the webServer below starts it). */
export const E2E_API_URL = `http://localhost:${API_PORT}/api/v1`;
const WEB_PORT = 4173;
const WEB_URL = `http://localhost:${WEB_PORT}`;
const PHP = process.env.E2E_PHP ?? 'php';

export const E2E_DATABASE = 'gccc_followup_e2e';
/** The phone fingerprint key (test-only) for the seeder and the API alike, so seeded people match. */
export const E2E_PHONE_HASH_KEY = 'e2e-only-phone-hash-key';

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.js',
  // The PHP development server answers one request at a time, so keep it light.
  workers: 2,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  forbidOnly: Boolean(process.env.CI),
  reporter: [['list']],
  use: { baseURL: WEB_URL, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'Mobile Safari', use: { ...devices['iPhone 13'] } },
    { name: 'Mobile Chrome', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    {
      // PHP's built-in server with Laravel's router script, run from api/public
      // (server.php serves from the working directory). Not `artisan serve`: it
      // passes the server only the variables named in api/.env, so settings
      // below that .env doesn't name (LOGO_STORE) would never reach the API.
      // OPcache is switched on for this server only: without it each request
      // took 2–4 s on Windows, and a page's queued requests overran the 10 s checks.
      command: `"${PHP}" -d zend_extension=opcache -d opcache.enable_cli=1 -S 127.0.0.1:${API_PORT} ../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php`,
      cwd: '../api/public',
      url: `http://localhost:${API_PORT}/up`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        DB_DATABASE: E2E_DATABASE,
        // A DB_URL in api/.env would win over DB_DATABASE and point at the dev database.
        DB_URL: '',
        CORS_ALLOWED_ORIGINS: WEB_URL,
        SPA_URL: WEB_URL,
        MAIL_MAILER: 'log',
        QUEUE_CONNECTION: 'sync',
        // Per-request caches: rate limits don't carry between the journeys.
        CACHE_STORE: 'array',
        SESSION_DRIVER: 'array',
        // Church logos are kept in memory: no Cloudinary account or calls.
        LOGO_STORE: 'fake',
        // Sermons come from a made-up channel: no YouTube key or calls (phase K).
        YOUTUBE_SOURCE: 'fake',
        // The phone fingerprint key for duplicate checks; a test-only value.
        PHONE_HASH_KEY: E2E_PHONE_HASH_KEY,
      },
    },
    {
      command: `npx vite build --outDir dist-e2e && npx vite preview --outDir dist-e2e --port ${WEB_PORT} --strictPort`,
      url: WEB_URL,
      reuseExistingServer: false,
      timeout: 180_000,
      env: { VITE_API_URL: E2E_API_URL },
    },
  ],
});
