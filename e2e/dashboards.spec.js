import { expect, test } from '@playwright/test';
import { expectAccessible, signedInAs } from './fixtures.js';

// Phase F (spec 12): each role's Home and its working lists. Read-only, so
// every project runs every journey.

test('a first timer’s Home shows their journey, who follows them up and the next service', async ({ page }) => {
  await signedInAs(page, 'first_timer');
  await page.goto('/dashboard');

  const journey = page.getByRole('region', { name: 'Your journey' });
  await expect(journey.getByRole('progressbar', { name: /of 5 visits$/ })).toBeVisible();
  await expect(journey.getByText('Wale Worker')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Next service' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Your details' })).toBeVisible();
  await expectAccessible(page);
});

test('a Follow-up member’s Home shows their follow-up list, units, the next service and the Glory Team’s birthdays', async ({ page }) => {
  await signedInAs(page, 'worker');
  await page.goto('/dashboard');

  await expect(page.getByRole('region', { name: 'Your follow-up list' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Your units' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Next service' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Birthdays this month' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Follow-up', exact: true })).toHaveCount(0);
  await expectAccessible(page);
});

test('a Follow-up leader’s Home shows the follow-up picture and the latest attendance', async ({ page }) => {
  await signedInAs(page, 'leader');
  await page.goto('/dashboard');

  const overview = page.getByRole('region', { name: 'Follow-up', exact: true });
  await expect(overview.getByRole('list', { name: 'First timers by status' })).toBeVisible();
  await expect(overview.getByRole('link', { name: /^Not contacted \d+$/ })).toHaveAttribute(
    'href',
    '/dashboard/first-timers?journey=not_contacted',
  );
  await expect(overview.getByRole('list', { name: 'Who follows up how many' }).getByText('Wale Worker')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Attendance', exact: true }).getByRole('link', { name: 'See the statistics' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Run the church' })).toHaveCount(0);
  await expectAccessible(page);
});

test('an admin’s Home adds Run the church; the super admin’s adds email health', async ({ page }) => {
  await signedInAs(page, 'admin');
  await page.goto('/dashboard');
  await expect(page.getByRole('region', { name: 'Run the church' }).getByRole('link', { name: 'Who signs in' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Email health' })).toHaveCount(0);

  await signedInAs(page, 'super_admin');
  await page.goto('/dashboard');
  await expect(page.getByRole('region', { name: 'Email health' }).getByRole('list', { name: 'The last 7 days' })).toBeVisible();
  await expectAccessible(page);
});
