import { expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config.js';
import { expectAccessible, memberIdByName, seeded, signedInAs, uniqueLetters, uniqueName } from './fixtures.js';

/** Invites a member through the API as the seeded admin. Resolves to the account. */
async function inviteMember(request, firstName, email) {
  const response = await request.post(`${E2E_API_URL}/accounts`, {
    headers: { Authorization: `Bearer ${seeded().admin.token}`, Accept: 'application/json' },
    data: { first_name: firstName, last_name: 'Leaving', email, gender: 'female', role: 'worker' },
  });
  expect(response.status()).toBe(201);
  return (await response.json()).data;
}

async function deactivate(page, name) {
  await page.getByRole('button', { name: 'Deactivate' }).click();
  await page.getByRole('alertdialog', { name: `Deactivate ${name}?` }).getByRole('button', { name: 'Deactivate' }).click();
  await expect(page.getByRole('button', { name: 'Reactivate' })).toBeVisible();
}

test('the admin deactivates a member, reactivates them, then deletes them for good (2F items 3 and 4)', async ({ page, request }, testInfo) => {
  const firstName = uniqueLetters(testInfo);
  const name = `${firstName} Leaving`;
  const email = `${uniqueName(testInfo, 'lifecycle')}@e2e.test`;
  await inviteMember(request, firstName, email);
  const personId = await memberIdByName(request, 'admin', name);
  await signedInAs(page, 'admin');

  // A member's sign-in lives under their place on Members (phase O).
  await page.goto(`/dashboard/members/${personId}/account`);
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  await deactivate(page, name);
  await page.getByRole('button', { name: 'Reactivate' }).click();
  await expect(page.getByRole('button', { name: 'Deactivate' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Delete permanently' })).toHaveCount(0);

  await deactivate(page, name);
  await page.getByRole('button', { name: 'Delete permanently' }).click();
  const confirm = page.getByRole('alertdialog', { name: `Delete ${name} permanently?` });
  await expect(confirm.getByRole('button', { name: 'Delete permanently' })).toBeDisabled();
  await expectAccessible(page);
  await confirm.getByLabel(`Type ${name} to confirm`).fill(name);
  await confirm.getByRole('button', { name: 'Delete permanently' }).click();

  // Their person goes with the account, so it's back to Members, where they're no longer found.
  await expect(page.getByText(`${name} deleted.`)).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'Members' })).toBeVisible();
  await page.getByLabel('Search members').fill(name);
  await page.getByLabel('Search members').press('Enter');
  await expect(page.getByRole('heading', { name: 'No one matches' })).toBeVisible();
});
