import { expect, test } from '@playwright/test';
import { choose, expectAccessible, signedInAs, uniqueName } from './fixtures.js';

// Settings → Notification settings (round C2, ADR 0034): who gets each church-wide
// notice, and how each automatic message goes. Every project shares one
// church, so only chromium saves changes, and only to "Back from travelling"
// and the birthday greeting's hour, which no other journey depends on.

test('an admin chooses who hears that someone is back from travelling', async ({ page }, testInfo) => {
  await signedInAs(page, 'admin');
  await page.goto('/dashboard/settings/notifications');
  await expect(page.getByRole('heading', { level: 1, name: 'Notification settings' })).toBeVisible();
  // Phase O: four groups of notices (attendance has none), then the automatic messages.
  for (const group of ['Birthdays', 'First timers and follow-up', 'Monday summaries', 'Join requests', 'Automatic messages']) {
    // Exact, and the group's own level: a notice's name may start with its group's, or be the same ("Join requests").
    await expect(page.getByRole('heading', { level: 2, name: group, exact: true })).toBeVisible();
  }
  // The seeded church's defaults: the Programs unit is there from the start (ADR 0034), so its people hear of birthdays.
  await expect(page.getByRole('list', { name: 'Who gets Birthdays today' })).toContainText('Programs');
  await expect(page.getByRole('list', { name: 'Who gets Back from travelling' })).toContainText(
    'Follow-up leaders',
  );
  await expect(page.getByRole('list', { name: 'Who gets Weekly summary' })).toContainText('All admins');
  await expectAccessible(page);

  // Chromium saves Wale; the others add (and never save) Chidi, so no project finds its person already chosen.
  const saves = testInfo.project.name === 'chromium';
  const [search, person] = saves ? ['Wale', 'Wale Worker'] : ['Chidi', 'Chidi Leader'];
  await page.getByRole('button', { name: 'Change who gets Back from travelling' }).click();
  const dialog = page.getByRole('dialog', { name: 'Who gets Back from travelling' });
  await expect(dialog.getByRole('checkbox', { name: 'Follow-up' })).toBeChecked();
  await dialog.getByText('All admins', { exact: true }).click();
  await dialog.getByLabel('Find someone in the Glory Team').fill(search);
  await dialog.getByLabel('Find someone in the Glory Team').press('Enter');
  await dialog.getByRole('button', { name: `Add ${person}` }).click();
  await expect(dialog.getByRole('list', { name: 'Chosen people' })).toContainText(person);
  await expectAccessible(page);

  test.skip(!saves, 'Only the chromium project saves the church’s notices.');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved who gets Back from travelling')).toBeVisible();
  const chosen = page.getByRole('list', { name: 'Who gets Back from travelling' });
  await expect(chosen).toContainText('All admins');
  await expect(chosen).toContainText('Follow-up leaders');
  await expect(chosen).toContainText('Wale Worker');
});

test('an admin sets the hour the birthday greeting is emailed', async ({ page }, testInfo) => {
  await signedInAs(page, 'admin');
  await page.goto('/dashboard/settings/notifications');
  const greeting = page.getByRole('list', { name: 'How Birthday greeting goes' });
  // Emailed by itself at 8:00 am, and asked by hand for those it wasn't emailed to, until an admin changes it.
  await expect(greeting).toContainText(/Emailed at (8:00 am|1:00 pm)/);
  await expect(greeting).toContainText('By hand to those not emailed');

  await page.getByRole('button', { name: 'Change how Birthday greeting goes' }).click();
  const dialog = page.getByRole('dialog', { name: 'Birthday greeting' });
  await expect(dialog.getByRole('switch', { name: 'Email it by itself' })).toBeChecked();
  await expect(
    dialog.getByRole('radiogroup', { name: 'Ask someone to send it by WhatsApp to' }),
  ).toBeVisible();
  await expectAccessible(page);

  test.skip(
    testInfo.project.name !== 'chromium',
    'Only the chromium project saves the church’s automatic messages.',
  );
  await choose(dialog, page, 'Time', '1:00 pm');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved how Birthday greeting goes')).toBeVisible();
  await expect(greeting).toContainText('Emailed at 1:00 pm');
});

test('a Follow-up leader who isn’t an admin can’t open Notifications', async ({ page }) => {
  await signedInAs(page, 'leader');
  await page.goto('/dashboard/settings/notifications');
  await expect(
    page.getByRole('heading', { level: 1, name: 'You don’t have access to this page' }),
  ).toBeVisible();
});

// The Notifications page (phase Q): every project's admin writes to the same usher, so each
// acts only on the row that names its own group.
test('someone reads, marks unread and deletes a notification on their own page', async ({ page, browser }, testInfo) => {
  test.setTimeout(120_000);
  const title = uniqueName(testInfo, 'Choir');
  await signedInAs(page, 'admin');
  await page.goto('/dashboard/inbox');
  await page.getByRole('button', { name: 'New message' }).click();
  const writing = page.getByRole('dialog', { name: 'New message' });
  for (const person of ['Uche Usher', 'Chidi Leader']) {
    await writing.getByRole('searchbox', { name: 'Find someone' }).fill(person.split(' ')[0]);
    await writing.getByRole('searchbox', { name: 'Find someone' }).press('Enter');
    await writing.getByRole('button', { name: `Add ${person}` }).click();
  }
  await writing.getByLabel(/Group name/).fill(title);
  await writing.getByLabel('Message', { exact: true }).fill('Rehearsal is at five.');
  await writing.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByRole('heading', { level: 2, name: title })).toBeVisible();

  const context = await browser.newContext(testInfo.project.use);
  const usher = await context.newPage();
  await signedInAs(usher, 'usher');
  await usher.goto('/dashboard');
  await usher.getByRole('button', { name: /^Notifications, \d+ unread$/ }).click();
  await usher.getByRole('dialog', { name: 'Notifications' }).getByRole('link', { name: 'See all notifications' }).click();
  await expect(usher.getByRole('heading', { level: 1, name: 'Notifications' })).toBeVisible();
  await usher.getByRole('tab', { name: /^Unread/ }).click();
  await expect(usher).toHaveURL(/state=unread/);
  const row = usher.getByRole('main').getByRole('link', { name: new RegExp(`^Ada Admin wrote in ${title}\\.`) });
  await expect(row).toBeVisible();
  await expectAccessible(usher);

  // Read, it leaves the Unread tab; under All it's still there, and can be unread again.
  const menu = usher.getByRole('button', { name: `Actions for “Ada Admin wrote in ${title}.”` });
  await menu.click();
  await usher.getByRole('menuitem', { name: 'Mark as read' }).click();
  await expect(row).toBeHidden();
  await usher.getByRole('tab', { name: 'All', exact: true }).click();
  await expect(row).toBeVisible();
  await expect(row).not.toHaveAccessibleName(/Unread$/);
  await menu.click();
  await usher.getByRole('menuitem', { name: 'Mark as unread' }).click();
  await expect(row).toHaveAccessibleName(/Unread$/);

  await menu.click();
  await usher.getByRole('menuitem', { name: 'Delete' }).click();
  const asking = usher.getByRole('alertdialog', { name: 'Delete this notification?' });
  await expectAccessible(usher);
  await asking.getByRole('button', { name: 'Delete it' }).click();
  await expect(asking).toBeHidden();
  await expect(row).toBeHidden();

  // And to what they choose to get, at its place on My profile.
  await usher.getByRole('link', { name: 'Choose what you get' }).click();
  await expect(usher.getByRole('heading', { level: 2, name: 'Email notifications' })).toBeInViewport();
  await context.close();
});
