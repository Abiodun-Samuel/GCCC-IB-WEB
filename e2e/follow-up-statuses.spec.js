import { expect, test } from '@playwright/test';
import { expectAccessible, signedInAs, uniqueLetters } from './fixtures.js';

// Follow-up statuses (phase M, ADR 0043). The stages' names are read by the
// journeys running beside this one, so it changes only a reason of its own.

test('an admin adds a stop reason, renames it and retires it', async ({ page }, testInfo) => {
  const reason = `Away ${uniqueLetters(testInfo)}`.slice(0, 40);
  await signedInAs(page, 'admin');
  await page.goto('/dashboard/settings/follow-up-statuses');
  await expect(page.getByRole('table', { name: 'Journey stages' })).toContainText('Fully integrated');
  const reasons = page.getByRole('table', { name: 'Stop reasons' });
  await expect(reasons).toContainText('Built in');
  await expectAccessible(page);

  await page.getByRole('button', { name: 'Add a stop reason' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add a stop reason' });
  await dialog.getByLabel('Name').fill(reason);
  await dialog.getByRole('button', { name: 'Add reason' }).click();
  await expect(page.getByText('Reason added')).toBeVisible();

  const row = reasons.getByRole('row').filter({ hasText: reason });
  await row.getByRole('button', { name: `Actions for ${reason}` }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  const editing = page.getByRole('dialog', { name: `Edit ${reason}` });
  await editing.getByLabel(/What it means/).fill('Serving outside the country for now.');
  await editing.getByRole('button', { name: 'Save' }).click();
  await expect(row).toContainText('Serving outside the country for now.');

  await row.getByRole('button', { name: `Actions for ${reason}` }).click();
  await page.getByRole('menuitem', { name: 'Retire' }).click();
  await expect(row).toContainText('Retired');
  await expectAccessible(page);
});

test('a Follow-up leader can’t open the follow-up statuses', async ({ page }) => {
  await signedInAs(page, 'leader');
  await page.goto('/dashboard/settings/follow-up-statuses');
  await expect(page.getByRole('heading', { level: 1, name: 'You don’t have access to this page' })).toBeVisible();
});
