import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { E2E_API_URL, E2E_DATABASE, E2E_PHONE_HASH_KEY } from '../playwright.config.js';

const apiDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../api');

/**
 * Starts every run from a clean throwaway database: drop and create
 * gccc_followup_e2e (never any other database), migrate, then seed the known
 * accounts with E2eSeeder (which refuses any database not ending in _e2e).
 */
export default async function globalSetup() {
  const mysql = process.env.E2E_MYSQL ?? 'mysql';
  const php = process.env.E2E_PHP ?? 'php';

  execFileSync(
    mysql,
    [
      '-u',
      process.env.E2E_MYSQL_USER ?? 'root',
      '-e',
      `DROP DATABASE IF EXISTS \`${E2E_DATABASE}\`; CREATE DATABASE \`${E2E_DATABASE}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`,
    ],
    // The password, if any, goes through MYSQL_PWD so it never shows in the process list.
    { stdio: 'inherit', env: { ...process.env, MYSQL_PWD: process.env.E2E_MYSQL_PASSWORD ?? '' } },
  );

  // DB_URL is emptied so a DB_URL in api/.env can't point migrations at the dev database.
  const env = {
    ...process.env,
    DB_DATABASE: E2E_DATABASE,
    DB_URL: '',
    QUEUE_CONNECTION: 'sync',
    MAIL_MAILER: 'log',
    // The seeder stores phone fingerprints; the API must use the same key.
    PHONE_HASH_KEY: E2E_PHONE_HASH_KEY,
  };
  execFileSync(php, ['artisan', 'migrate', '--force'], { cwd: apiDir, env, stdio: 'inherit' });
  execFileSync(php, ['artisan', 'db:seed', '--class=E2eSeeder', '--force'], {
    cwd: apiDir,
    env,
    stdio: 'inherit',
  });

  // The made-up channel's sermons (phase K), so the homepage and the library have some from the start.
  execFileSync(php, ['artisan', 'app:fetch-sermons'], { cwd: apiDir, env: { ...env, YOUTUBE_SOURCE: 'fake' }, stdio: 'inherit' });

  // Playwright starts the servers before this runs. PHP's built-in server compiles the
  // framework on its first requests, which can take many seconds on a cold Windows
  // file cache; pay that here, not inside a journey's 10s wait.
  const response = await fetch(`${E2E_API_URL}/auth/providers`, {
    signal: AbortSignal.timeout(90_000),
  });
  if (!response.ok) throw new Error(`The E2E API isn't answering (${response.status}).`);
}
