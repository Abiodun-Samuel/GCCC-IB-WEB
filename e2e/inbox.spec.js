import { expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config.js';
import { expectAccessible, seeded, signedInAs, uniqueName } from './fixtures.js';

// Messages between accounts (phase M, ADR 0043). Every project writes as the
// same seeded accounts, so each starts a group of its own name (two people
// share one conversation for good) and checks only that group's row.

/** The list shows a conversation again on its own within a minute; opening the inbox afresh asks at once. */
const conversationRow = (page, title) => page.getByRole('region', { name: 'Conversations' }).getByRole('link', { name: new RegExp(title) });

/** A link in the sidebar, or on phones in the drawer it opens. */
const inMenu = async (page, name) => {
  // Drawn first: whether there's a Menu button can't be told from a blank page.
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Main' });
  if (!(await nav.isVisible())) await page.getByRole('button', { name: 'Menu', exact: true }).click();
  return nav.getByRole('link', { name });
};

test('an admin starts a group; a member sees it unread, reads it and answers; the admin sees the answer', async ({ page, browser }, testInfo) => {
  test.setTimeout(120_000);
  const title = uniqueName(testInfo, 'Harvest');

  await signedInAs(page, 'admin');
  await page.goto('/dashboard/inbox');
  await expect(page.getByRole('heading', { level: 1, name: 'Inbox' })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('button', { name: 'New message' }).click();
  const dialog = page.getByRole('dialog', { name: 'New message' });
  for (const [search, person] of [
    ['Chidi', 'Chidi Leader'],
    ['Uche', 'Uche Usher'],
  ]) {
    await dialog.getByRole('searchbox', { name: 'Find someone' }).fill(search);
    await dialog.getByRole('searchbox', { name: 'Find someone' }).press('Enter');
    await dialog.getByRole('button', { name: `Add ${person}` }).click();
  }
  await dialog.getByLabel(/Group name/).fill(title);
  await dialog.getByLabel('Message', { exact: true }).fill('Can you both come an hour early on Sunday?');
  await expectAccessible(page);
  await dialog.getByRole('button', { name: 'Send' }).click();

  // It opens on its first message.
  await expect(page.getByRole('heading', { level: 2, name: title })).toBeVisible();
  const log = page.getByRole('log', { name: `Messages in ${title}` });
  await expect(log).toContainText('Can you both come an hour early on Sunday?');
  await expectAccessible(page);

  const context = await browser.newContext(testInfo.project.use);
  const usher = await context.newPage();
  await signedInAs(usher, 'usher');
  await usher.goto('/dashboard');
  // The menu counts what's unread, and the bell says who wrote and where.
  await expect(await inMenu(usher, /^Inbox\s*, \d+ unread/)).toBeVisible();
  await usher.goto('/dashboard');
  await usher.getByRole('button', { name: /^Notifications, \d+ unread$/ }).click();
  await expect(usher.getByRole('dialog', { name: 'Notifications' })).toContainText(`Ada Admin wrote in ${title}.`);
  await usher.keyboard.press('Escape');

  await usher.goto('/dashboard/inbox');
  const row = conversationRow(usher, title);
  await expect(row).toContainText('1 unread');
  await row.click();
  const theirs = usher.getByRole('log', { name: `Messages in ${title}` });
  await expect(theirs).toContainText('Can you both come an hour early on Sunday?');
  await usher.getByRole('textbox', { name: 'Message' }).fill('Yes, I’ll be there by seven.');
  await usher.getByRole('button', { name: 'Send' }).click();
  await expect(theirs).toContainText('Yes, I’ll be there by seven.');
  await expect(usher.getByRole('textbox', { name: 'Message' })).toHaveValue('');
  await expectAccessible(usher);

  // The admin's open conversation asks again every ten seconds.
  await expect(log).toContainText('Yes, I’ll be there by seven.', { timeout: 25_000 });

  // Read once, it's read in the list too.
  await usher.goto('/dashboard/inbox');
  await expect(conversationRow(usher, title)).not.toContainText('unread');
  await context.close();
});

test('a message’s sender corrects it, then deletes it; a group can be left', async ({ page, request }, testInfo) => {
  const title = uniqueName(testInfo, 'Choir');
  const headers = { Authorization: `Bearer ${seeded().admin.token}`, Accept: 'application/json' };
  const found = await (await request.get(`${E2E_API_URL}/people-to-message?search=Mobolaji`, { headers })).json();
  const started = await request.post(`${E2E_API_URL}/conversations`, {
    headers,
    data: { user_ids: [found.data[0].id], title, body: 'Rehearsal is at 5 pm.' },
  });
  expect(started.status()).toBe(201);
  const id = (await started.json()).data.id;

  await signedInAs(page, 'admin');
  await page.goto(`/dashboard/inbox/${id}`);
  const log = page.getByRole('log', { name: `Messages in ${title}` });
  await log.getByRole('button', { name: /^Actions for your message/ }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  const editing = page.getByRole('dialog');
  await editing.getByRole('textbox').fill('Rehearsal is at 6 pm.');
  await editing.getByRole('button', { name: 'Save' }).click();
  await expect(log).toContainText('Rehearsal is at 6 pm.');
  await expect(log).toContainText(', edited');

  await log.getByRole('button', { name: /^Actions for your message/ }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(log).toContainText('Message deleted');
  await expect(log).not.toContainText('Rehearsal');

  await page.getByRole('button', { name: `Options for ${title}` }).click();
  await page.getByRole('menuitem', { name: 'Leave the group' }).click();
  await page.getByRole('alertdialog', { name: `Leave ${title}?` }).getByRole('button', { name: 'Leave' }).click();
  await expect(page).toHaveURL(/\/dashboard\/inbox$/);
  await expect(page.getByText(`You left ${title}`)).toBeVisible();
  await expect(conversationRow(page, title)).toHaveCount(0);

  // What they left isn't theirs to open any more.
  await page.goto(`/dashboard/inbox/${id}`);
  await expect(page.getByText('This conversation isn’t available')).toBeVisible();
});

test('someone reading further up stays there, and reads new messages when they go down to them', async ({ page, request }, testInfo) => {
  const title = uniqueName(testInfo, 'Outreach');
  const as = (who) => ({ Authorization: `Bearer ${seeded()[who].token}`, Accept: 'application/json' });
  const found = await (await request.get(`${E2E_API_URL}/people-to-message?search=Uche`, { headers: as('admin') })).json();
  const plan = Array.from({ length: 60 }, (_, line) => `Stop ${line + 1}`).join('\n');
  const started = await request.post(`${E2E_API_URL}/conversations`, { headers: as('admin'), data: { user_ids: [found.data[0].id], title, body: plan } });
  expect(started.status()).toBe(201);
  const conversation = `${E2E_API_URL}/conversations/${(await started.json()).data.id}`;
  const unread = async () => {
    const list = await (await request.get(`${E2E_API_URL}/conversations?search=${encodeURIComponent(title)}`, { headers: as('admin') })).json();
    return list.data[0].unread_count;
  };

  await signedInAs(page, 'admin');
  await page.goto(conversation.replace(/^.*\/conversations\//, '/dashboard/inbox/'));
  const log = page.getByRole('log', { name: `Messages in ${title}` });
  await expect(log).toContainText('Stop 60');
  await log.evaluate((element) => element.scrollTo({ top: 0 }));
  expect((await request.post(`${conversation}/messages`, { headers: as('usher'), data: { body: 'I can take the first ten.' } })).status()).toBe(201);

  const down = page.getByRole('button', { name: 'New messages' });
  await expect(down).toBeVisible({ timeout: 25_000 });
  expect(await log.evaluate((element) => element.scrollTop)).toBe(0);
  expect(await unread()).toBe(1);
  await expectAccessible(page);

  await down.click();
  await expect(log.getByText('I can take the first ten.')).toBeInViewport();
  await expect(down).toHaveCount(0);
  await expect.poll(unread).toBe(0);
});

test('a first timer can write to who follows them up, and to no one outside follow-up', async ({ page }) => {
  await signedInAs(page, 'first_timer');
  await page.goto('/dashboard/inbox');
  await page.getByRole('button', { name: 'New message' }).click();
  const dialog = page.getByRole('dialog', { name: 'New message' });
  const find = dialog.getByRole('searchbox', { name: 'Find someone' });
  await find.fill('Wale');
  await find.press('Enter');
  await expect(dialog.getByRole('button', { name: 'Add Wale Worker' })).toBeVisible();
  // An usher has nothing to do with their follow-up.
  await find.fill('Uche');
  await find.press('Enter');
  await expect(dialog.getByText('No one found.')).toBeVisible();
});
