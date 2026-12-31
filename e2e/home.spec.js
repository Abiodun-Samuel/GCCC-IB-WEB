import { expect, test } from '@playwright/test';
import { expectAccessible, signedInAs } from './fixtures.js';

/** A stat tile's value: the number under its label. */
const statValue = async (page, label) => {
  const tile = page.getByRole('main').locator('dl > div').filter({ has: page.getByText(label, { exact: true }) });
  return Number((await tile.locator('dd > span').first().textContent()).replace(/,/g, ''));
};

test('an admin’s Home shows the church’s counts and who is waiting', async ({ page }) => {
  await signedInAs(page, 'admin');
  await page.goto('/dashboard');

  await expect(page.getByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening), Ada$/ })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Share your join link' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Can sign in' })).toBeVisible();

  // Ada, Chidi, Wale, Uche and Mobolaji at least; other journeys may add more as they run.
  expect(await statValue(page, 'Can sign in')).toBeGreaterThanOrEqual(5);
  expect(await statValue(page, 'Waiting for approval')).toBeGreaterThanOrEqual(1);
  await expect(page.getByRole('region', { name: 'Waiting for approval' }).getByText('Oluwaseun Adebayo')).toBeVisible();
  await expectAccessible(page);
});

test('the super admin opens the church’s Home from the homepage (phase H)', async ({ page }) => {
  await signedInAs(page, 'super_admin');
  await page.goto('/');
  await page.getByRole('button', { name: /^Account menu:/ }).filter({ visible: true }).first().click();
  await page.getByRole('menuitem', { name: 'Dashboard' }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening), Platform$/ })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Share your join link' })).toBeVisible();
  expect(await statValue(page, 'Can sign in')).toBeGreaterThanOrEqual(5);
  await expectAccessible(page);
});
