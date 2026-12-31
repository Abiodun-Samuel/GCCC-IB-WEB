import { expect, test } from '@playwright/test';
import { choose, expectAccessible, memberIdByName, signedInAs, uniqueLetters, uniqueName } from './fixtures.js';

/** Opens a member's sign-in page (phase O: under Members), found by their name. */
async function openAccount(page, request, who, name) {
  const personId = await memberIdByName(request, who, name);
  await page.goto(`/dashboard/members/${personId}/account`);
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

/** Invites someone from Members' "Invite to sign in" (phase O: it replaced Glory Team's "Add a member"). */
async function invite(page, { firstName, lastName, email, gender }) {
  await page.goto('/dashboard/members');
  await page.getByRole('button', { name: 'Invite to sign in' }).click();
  const dialog = page.getByRole('dialog', { name: 'Invite someone to sign in' });
  await dialog.getByLabel('First name').fill(firstName);
  await dialog.getByLabel('Last name').fill(lastName);
  await dialog.getByLabel('Email').fill(email);
  await dialog.getByRole('radiogroup', { name: 'Gender' }).getByText(gender, { exact: true }).click();
  return dialog;
}

test.describe('an admin', () => {
  test.beforeEach(async ({ page }) => {
    await signedInAs(page, 'admin');
  });

  test('invites someone, sees them as Invited, then deactivates them', async ({ page, request }, testInfo) => {
    const email = `${uniqueName(testInfo, 'invitee')}@e2e.test`;
    const firstName = uniqueLetters(testInfo);
    const name = `${firstName} Invitee`;

    const dialog = await invite(page, { firstName, lastName: 'Invitee', email, gender: 'Female' });
    await expectAccessible(page);
    await dialog.getByRole('button', { name: 'Send invitation' }).click();
    await expect(page.getByText(`Invitation sent to ${email}`)).toBeVisible();

    await page.getByLabel('Search members').fill(name);
    await page.getByLabel('Search members').press('Enter');
    const table = page.getByRole('table', { name: 'Members' });
    // A header row and theirs: wait for the search to land before reading it.
    await expect(table.getByRole('row')).toHaveCount(2);
    await expect(table.getByRole('row').nth(1)).toContainText('Invited');
    await expectAccessible(page);

    await openAccount(page, request, 'admin', name);
    await expectAccessible(page);
    await page.getByRole('button', { name: 'Deactivate' }).click();
    const confirm = page.getByRole('alertdialog', { name: `Deactivate ${name}?` });
    await confirm.getByRole('button', { name: 'Deactivate' }).click();
    await expect(page.getByRole('button', { name: 'Reactivate' })).toBeVisible();
    await expect(page.getByText('Deactivated', { exact: true })).toBeVisible();
  });
});

// Phase A: only a super admin gives or takes the admin role.
test.describe('roles', () => {
  test('a super admin makes a member an admin, and an admin can’t', async ({ page, browser, request }, testInfo) => {
    const email = `${uniqueName(testInfo, 'promoted')}@e2e.test`;
    const firstName = uniqueLetters(testInfo);
    const name = `${firstName} Promoted`;
    await signedInAs(page, 'super_admin');

    const dialog = await invite(page, { firstName, lastName: 'Promoted', email, gender: 'Male' });
    await dialog.getByRole('button', { name: 'Send invitation' }).click();
    await expect(page.getByText(`Invitation sent to ${email}`)).toBeVisible();

    await openAccount(page, request, 'super_admin', name);
    await choose(page, page, 'Role', 'Admin');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Account saved')).toBeVisible();

    // An admin sees the new admin's account read-only, and gives members only.
    const adminContext = await browser.newContext();
    const asAdmin = await adminContext.newPage();
    await signedInAs(asAdmin, 'admin');
    await openAccount(asAdmin, request, 'admin', name);
    // Read-only: the Details card says the role (the banner's Role fact says it too).
    await expect(asAdmin.getByRole('region', { name: 'Details', exact: true }).getByText('Admin', { exact: true })).toBeVisible();
    await expect(asAdmin.getByRole('region', { name, exact: true }).getByText('Admin', { exact: true })).toBeVisible();
    await expect(asAdmin.getByRole('button', { name: 'Save changes' })).toHaveCount(0);
    await expect(asAdmin.getByRole('button', { name: 'Deactivate' })).toHaveCount(0);

    await openAccount(asAdmin, request, 'admin', 'Wale Worker');
    await asAdmin.getByRole('button', { name: /Role/ }).click();
    await expect(asAdmin.getByRole('option')).toHaveText(['Member']);
    await expectAccessible(asAdmin);
    await adminContext.close();
  });

  test('the last super admin can’t step down', async ({ page, request }) => {
    await signedInAs(page, 'super_admin');
    await openAccount(page, request, 'super_admin', 'Platform Owner');

    await choose(page, page, 'Role', 'Admin');
    await page.getByRole('button', { name: 'Save changes' }).click();

    await expect(
      page.getByRole('alert').filter({ hasText: 'The church must keep at least one active super admin.' }),
    ).toBeVisible();
    await expectAccessible(page);
  });
});

test('Church details shows who runs the church; only a super admin can add one (ADR 0059)', async ({ page }, testInfo) => {
  await signedInAs(page, 'super_admin');
  await page.goto('/dashboard/settings/church');
  const admins = page.getByRole('table', { name: 'Church admins' });
  await expect(admins.getByRole('row').filter({ hasText: 'Platform Owner (you)' })).toContainText('Super admin');
  await expect(admins.getByRole('row').filter({ hasText: 'admin@e2e.test' })).toContainText('Ada Admin');

  await page.getByRole('button', { name: 'Add an admin' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add a church admin' });
  await dialog.getByRole('searchbox', { name: 'Find a member' }).fill('Wale');
  await dialog.getByRole('searchbox', { name: 'Find a member' }).press('Enter');
  // Seen, not made: the seeded accounts are every journey's, and a change signs theirs out.
  await expect(dialog.getByText(/^Wale Worker \(/)).toBeVisible();
  await expectAccessible(page);
  await dialog.getByRole('button', { name: 'Cancel' }).click();

  const admin = await page.context().browser().newContext({ baseURL: testInfo.project.use.baseURL });
  const theirs = await admin.newPage();
  await signedInAs(theirs, 'admin');
  await theirs.goto('/dashboard/settings/church');
  await expect(theirs.getByText('A super admin adds and removes admins.')).toBeVisible();
  await expect(theirs.getByRole('button', { name: 'Add an admin' })).toHaveCount(0);
  await admin.close();
});
