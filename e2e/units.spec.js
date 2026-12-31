import { expect, test } from '@playwright/test';
import { choose, expectAccessible, signedInAs, uniqueLetters } from './fixtures.js';

// Units and their leaders (2E, ADR 0022): the admin creates a unit and
// appoints its leader; the leader adds members but appoints no one; someone
// in no Follow-up unit works with no people.

test('an admin creates a unit and makes Media’s leader its leader, who adds the usher but appoints no one', async ({ page, browser }, testInfo) => {
  // Two people's sessions and many saves: WebKit needs more than the default minute.
  test.slow();
  // Each browser project makes its own unit, so they never meet.
  const unit = `Choir ${uniqueLetters(testInfo)}`;

  await signedInAs(page, 'admin');
  await page.goto('/dashboard/units');
  await expect(page.getByRole('heading', { level: 1, name: 'Units' })).toBeVisible();
  await page.getByRole('button', { name: 'New unit' }).click();
  const naming = page.getByRole('dialog', { name: 'New unit' });
  await naming.getByLabel('Name').fill(unit);
  await naming.getByRole('button', { name: 'Add unit' }).click();
  await expect(page.getByText('Unit added')).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('link', { name: unit }).click();
  await expect(page.getByRole('heading', { level: 1, name: unit })).toBeVisible();
  await page.getByRole('button', { name: 'Add a member' }).click();
  const adding = page.getByRole('dialog', { name: `Add a member to ${unit}` });
  await adding.getByRole('searchbox', { name: 'Find someone' }).fill('Mobolaji');
  await adding.getByRole('button', { name: 'Search', exact: true }).click();
  await adding.getByText('Mobolaji Media (media@e2e.test)', { exact: true }).click();
  await choose(adding, page, 'Place', 'Leader');
  await adding.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByText(`Mobolaji Media added to ${unit}`)).toBeVisible();
  await expect(page.getByRole('table', { name: 'Members' }).getByRole('row').filter({ hasText: 'Mobolaji Media' })).toContainText('Leader');
  await expectAccessible(page);

  // Media's leader now leads this unit too: they add the usher, as a plain member.
  const context = await browser.newContext(testInfo.project.use);
  const leader = await context.newPage();
  await signedInAs(leader, 'media_leader');
  await leader.goto('/dashboard/units');
  await leader.getByRole('link', { name: unit }).click();
  await expect(leader.getByRole('heading', { level: 1, name: unit })).toBeVisible();
  await leader.getByRole('button', { name: 'Add a member' }).click();
  const leaderAdding = leader.getByRole('dialog', { name: `Add a member to ${unit}` });
  await leaderAdding.getByRole('searchbox', { name: 'Find someone' }).fill('Uche');
  await leaderAdding.getByRole('button', { name: 'Search', exact: true }).click();
  await leaderAdding.getByText('Uche Usher (usher@e2e.test)', { exact: true }).click();
  await expect(leaderAdding.getByRole('button', { name: /Place/ })).toHaveCount(0);
  await leaderAdding.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(leader.getByText(`Uche Usher added to ${unit}`)).toBeVisible();

  const members = leader.getByRole('table', { name: 'Members' });
  await expect(members.getByRole('row').filter({ hasText: 'Uche Usher' })).toContainText('Member');
  // Leaders aren't theirs to move; a plain member they can only take out.
  await expect(members.getByRole('button', { name: 'Actions for Mobolaji Media' })).toHaveCount(0);
  await members.getByRole('button', { name: 'Actions for Uche Usher' }).click();
  await expect(leader.getByRole('menuitem')).toHaveText(['Remove from unit']);
  await leader.keyboard.press('Escape');
  await expectAccessible(leader);
  await context.close();
});

test('an usher has Attendance but no First timers, Members, Messages or Units, and can’t open them', async ({ page }) => {
  await signedInAs(page, 'usher');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/dashboard');

  await expect(page.getByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening), Uche$/ })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Your units' })).toContainText('Ushering (Member)');
  const nav = page.getByRole('navigation', { name: 'Main' });
  // Everyone has the Notifications page (phase Q, ADR 0047).
  await expect(nav.getByRole('link')).toHaveText(['Home', /^Inbox/, /^Notifications/, 'Attendance', 'Events', 'My profile', 'Visit the website']);
  await expectAccessible(page);

  for (const path of ['/dashboard/first-timers', '/dashboard/members', '/dashboard/messages', '/dashboard/units']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: 'You don’t have access to this page' })).toBeVisible();
  }
});
