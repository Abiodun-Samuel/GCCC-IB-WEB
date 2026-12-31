import { expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config.js';
import { choose, expectAccessible, signedInAs, uniqueName } from './fixtures.js';

// Phase P: the activity log, for super admins only. The log is read, never
// changed, so every project runs it; a failed sign-in gives it a fresh row.

test('a super admin finds a failed sign-in in the activity log, by kind', async ({ page, request }, testInfo) => {
  const refused = await request.post(`${E2E_API_URL}/auth/sign-in`, {
    headers: { Accept: 'application/json' },
    data: { email: `${uniqueName(testInfo, 'nobody')}@example.com`, password: 'not-a-real-password' },
  });
  expect(refused.status()).toBe(422);

  await signedInAs(page, 'super_admin');
  await page.goto('/dashboard/activity-log');
  await expect(page.getByRole('heading', { level: 1, name: 'Activity log' })).toBeVisible();
  const log = page.getByRole('table', { name: 'Activity log' });
  await expect(log).toBeVisible();

  await choose(page, page, 'Kind', 'Signing in and passwords');
  await expect(page).toHaveURL(/\?kind=sign_in$/);
  const failed = log.getByRole('row').filter({ hasText: 'Sign-in failed: no account uses that email' }).first();
  await expect(failed).toContainText('Someone');
  await expectAccessible(page);
});

test('an admin can’t open the activity log', async ({ page }) => {
  await signedInAs(page, 'admin');
  await page.goto('/dashboard/activity-log');
  await expect(page.getByRole('heading', { level: 1, name: 'You don’t have access to this page' })).toBeVisible();
});
