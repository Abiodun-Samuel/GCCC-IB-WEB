import { expect, test } from '@playwright/test';
import { expectAccessible, signedInAs, uniqueName } from './fixtures.js';

test('an admin invites someone to sign in from + New', async ({ page }, testInfo) => {
  const email = `${uniqueName(testInfo, 'quickadd')}@e2e.test`;
  await signedInAs(page, 'admin');
  await page.goto('/dashboard');

  // The header's + New shows at every width (an icon alone on phones).
  await page.getByRole('banner').getByRole('button', { name: 'New' }).click();
  await expect(page.getByRole('menu', { name: 'New' })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('menuitem', { name: 'Invite to sign in' }).click();

  // Phase O: the invitation is on Members.
  await expect(page).toHaveURL(/\/dashboard\/members\?new=1$/);
  const dialog = page.getByRole('dialog', { name: 'Invite someone to sign in' });
  await dialog.getByLabel('First name').fill('Quick');
  await dialog.getByLabel('Last name').fill('Added');
  await dialog.getByLabel('Email').fill(email);
  await dialog.getByRole('radiogroup', { name: 'Gender' }).getByText('Female', { exact: true }).click();
  await dialog.getByRole('button', { name: 'Send invitation' }).click();

  await expect(page.getByText(`Invitation sent to ${email}`)).toBeVisible();
  await expect(page).toHaveURL(/\/dashboard\/members$/);
});
