import { expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config.js';
import { addPerson, choose, expectAccessible, memberIdByName, seeded, signedInAs, uniqueLetters } from './fixtures.js';

// Members (phase B; phase O: a page of its own, for the Glory Team and every
// other member): an admin adds a member of the church, who needs no phone,
// no way in and nobody to follow them up, and finds them under Members.

test('an admin adds a member with no phone and finds them under Members', async ({ page }, testInfo) => {
  const firstName = uniqueLetters(testInfo);
  await signedInAs(page, 'admin');

  await page.goto('/dashboard/members/new');
  await expect(page.getByRole('heading', { level: 1, name: 'Add a member' })).toBeVisible();
  // A member came in no particular way.
  await expect(page.getByRole('radiogroup', { name: 'How they came in' })).toHaveCount(0);
  await page.getByLabel('First name').fill(firstName);
  await page.getByLabel('Last name').fill('Member');
  await page.getByRole('radiogroup', { name: 'Gender' }).getByText('Male', { exact: true }).click();
  await page.getByText('They agreed to be contacted', { exact: true }).click();
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Add member' }).click();

  await expect(page.getByText('Member added')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: `${firstName} Member` })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Timeline' })).toContainText('Added by Ada Admin as a member.');

  await page.goto('/dashboard/members');
  await expect(page.getByRole('heading', { level: 1, name: 'Members' })).toBeVisible();
  const find = page.getByRole('search', { name: 'Find members' });
  await choose(find, page, 'Glory Team$', 'Not in the Glory Team');
  await expect(page).toHaveURL(/glory_team=no/);
  // Other journeys add people as they run; a search keeps this one on the first page.
  await page.getByLabel('Search members').fill(firstName);
  await page.getByLabel('Search members').press('Enter');
  const row = page.getByRole('table', { name: 'Members' }).getByRole('row').filter({ hasText: `${firstName} Member` });
  await expect(row).toContainText('Member');
  await expect(row).toContainText('Nobody');
  await expect(row).toContainText('Doesn’t sign in');
  await expectAccessible(page);
});

test('the Members list shows the Glory Team with their units', async ({ page }) => {
  await signedInAs(page, 'admin');
  await page.goto('/dashboard/members?glory_team=yes');
  await page.getByLabel('Search members').fill('Uche Usher');
  await page.getByLabel('Search members').press('Enter');
  const row = page.getByRole('table', { name: 'Members' }).getByRole('row').filter({ hasText: 'Uche Usher' });
  await expect(row).toContainText('Glory Team');
  await expect(row).toContainText('Ushering');
  await expectAccessible(page);
});

test('an admin adds ticked members to a unit from the list, and one from their page (ADR 0061)', async ({ page, request }, testInfo) => {
  const headers = { Authorization: `Bearer ${seeded().admin.token}`, Accept: 'application/json' };
  const firstName = uniqueLetters(testInfo);
  const unit = `Welcome desk ${firstName}`;
  const created = await request.post(`${E2E_API_URL}/units`, { headers, data: { name: unit } });
  expect(created.status()).toBe(201);
  // A member with no sign-in, who can't join yet, beside Uche, who can.
  await addPerson(request, 'admin', { first_name: firstName, last_name: 'Unsigned', membership: 'member', source: undefined });

  await signedInAs(page, 'admin');
  await page.goto('/dashboard/members');
  const table = page.getByRole('table', { name: 'Members' });
  const find = page.getByRole('searchbox', { name: 'Search members' });
  const bar = page.getByRole('region', { name: 'Selected people' });
  for (const [name, count] of [[`${firstName} Unsigned`, '1 selected'], ['Uche Usher', '2 selected']]) {
    await find.fill(name);
    await find.press('Enter');
    // The tick box's name is visually hidden; its label wraps the box people see.
    await table.locator('label', { hasText: `Select ${name}` }).click();
    await expect(bar).toContainText(count);
  }
  await expectAccessible(page);

  await bar.getByRole('button', { name: 'Add to a unit' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add 2 members to a unit' });
  await choose(dialog, page, 'Unit', unit);
  await expectAccessible(page);
  await dialog.getByRole('button', { name: 'Add to the unit' }).click();

  const result = page.getByRole('dialog', { name: `Uche Usher joined ${unit}` });
  await expect(result).toContainText(`${firstName} Unsigned`);
  await expect(result).toContainText('They don’t sign in yet.');
  await expectAccessible(page);
  await result.getByRole('button', { name: 'Done' }).click();
  // Everyone was dealt with, so nobody stays ticked.
  await expect(bar).not.toContainText('selected');
  await expect(bar.getByRole('checkbox', { name: 'Select all on this page' })).toBeFocused();

  await page.goto(`/dashboard/members/${await memberIdByName(request, 'admin', 'Simi Steward')}`);
  const units = page.getByRole('region', { name: 'Units' });
  await units.getByRole('button', { name: 'Add to a unit' }).click();
  const joining = page.getByRole('dialog', { name: 'Add Simi Steward to a unit' });
  await choose(joining, page, 'Unit', unit);
  await joining.getByRole('button', { name: 'Add to the unit' }).click();
  await expect(page.getByText(`Simi Steward joined ${unit}.`)).toBeVisible();
  await expect(units.getByRole('link', { name: unit })).toBeVisible();
});
