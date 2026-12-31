import { expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config.js';
import { signedInAs } from './fixtures.js';

// The website's headers (ADR 0057): `vite preview` sends the ones the build
// writes into .htaccess for Hostinger, so every journey runs under the real
// CSP. Here: a deep link has them, and no page breaks a rule of the CSP. A
// rule broken is fixed where it's broken, never by widening the CSP.

const API_ORIGIN = new URL(E2E_API_URL).origin;

// Playwright's trace recorder fetches the page's pictures itself, from the page,
// and connect-src rightly blocks that: Chromium reports it on a repeat visit, and
// with the recorder off it's gone. The site itself never fetches a picture.
test.use({ trace: 'off' });

/** Collects every CSP violation the page reports, from before its first script runs. */
async function watchViolations(page) {
  await page.addInitScript(() => {
    window.violations = [];
    document.addEventListener('securitypolicyviolation', (event) =>
      window.violations.push(`${event.effectiveDirective} ${event.blockedURI || 'inline'} ${event.sourceFile}:${event.lineNumber}`),
    );
  });
}

/**
 * The footer's map is Google's own page in a frame, under Google's own CSP,
 * and it keeps loading for as long as it's open, so the page never goes quiet.
 * Whether the frame may load at all is our CSP's call, made before this.
 */
async function leaveTheMapOut(page) {
  await page.route(/^https:\/\/(www|maps)\.google\.com\//, (route) => route.abort());
}

/**
 * Opens `path`, lets it finish loading, and scrolls to its end and back so
 * everything below the fold loads too; answers the violations it reported,
 * each with its page (a new page starts a new list).
 */
async function visit(page, path) {
  await page.goto(path);
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
  await page.waitForLoadState('networkidle');
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight / 2) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
  });
  await page.waitForLoadState('networkidle');
  return (await page.evaluate(() => window.violations)).map((violation) => `${path}: ${violation}`);
}

test('a deep link answers with the website’s security headers', async ({ page }) => {
  const response = await page.goto('/dashboard/settings/background-work');
  const headers = response.headers();

  expect(response.status()).toBe(200);
  expect(headers['content-security-policy']).toContain(`connect-src 'self' ${API_ORIGIN}`);
  expect(headers['content-security-policy']).not.toMatch(/unsafe-inline|unsafe-eval/);
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['x-frame-options']).toBe('DENY');
  expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
});

test('the website’s own pages break no rule of its CSP', async ({ page }) => {
  // Seven pages, each loaded to its end: longer than one journey on a phone.
  test.setTimeout(150_000);
  await watchViolations(page);
  await leaveTheMapOut(page);

  const violations = [];
  for (const path of ['/', '/about', '/sermons', '/privacy', '/contact', '/forms', '/sign-in']) {
    violations.push(...(await visit(page, path)));
  }

  expect(violations).toEqual([]);
});

test('the signed-in pages break no rule of its CSP, the editors included', async ({ page }) => {
  test.setTimeout(150_000);
  await watchViolations(page);
  await signedInAs(page, 'admin');

  const violations = [];
  for (const path of ['/dashboard', '/dashboard/messages/new', '/dashboard/events/new', '/dashboard/analytics']) {
    violations.push(...(await visit(page, path)));
  }

  // On a phone the menu is a dialog, which holds the page still behind it.
  await page.goto('/dashboard');
  const menu = page.getByRole('button', { name: 'Menu', exact: true });
  if (await menu.isVisible()) {
    await menu.click();
    await expect(page.getByRole('dialog', { name: 'Menu' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Menu' })).toBeHidden();
  }
  violations.push(...(await page.evaluate(() => window.violations)).map((violation) => `menu: ${violation}`));

  expect(violations).toEqual([]);
});
