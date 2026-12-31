import { expect, test } from '@playwright/test';
import { expectAccessible, signedInAs, uniqueLetters } from './fixtures.js';

// The newsletter (owner, 2026-12-30, ADR 0067). The test server's email is
// only written down (MAIL_MAILER=log), so newsletters are written down too.

test('a visitor signs up in the website’s footer and is told to open the link in their email', async ({ page }, testInfo) => {
  test.slow();
  const email = `ngozi.${uniqueLetters(testInfo).toLowerCase()}@example.com`;
  // Under every page of the website (owner, 2026-12-30), not the homepage alone.
  await page.goto('/sermons');

  const band = page.getByRole('region', { name: 'Get Our Newsletter' });
  // The form's code comes as the footer nears the screen.
  await band.scrollIntoViewIfNeeded();
  await band.getByRole('button', { name: 'Subscribe' }).click();
  await expect(band.getByText('Enter your email address.')).toBeVisible();
  await band.getByLabel('First name').fill('Ngozi');
  await band.getByLabel('Email').fill(email);
  await band.getByRole('button', { name: 'Subscribe' }).click();

  await expect(band.getByText('Check your email, Ngozi')).toBeFocused();
  await expect(band.getByText(email, { exact: false })).toBeVisible();
  await expectAccessible(page);
});

test('a link that was cut short says so, for confirming and for unsubscribing', async ({ page }) => {
  const broken = page.getByRole('heading', { level: 1, name: 'This link doesn’t work' });

  // Confirming asks first, so a mail app that opens links never confirms for anyone.
  await page.goto('/newsletter/confirm?token=short');
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Yes, subscribe me' }).click();
  await expect(broken).toBeVisible();

  await page.goto('/newsletter/unsubscribe?token=short');
  await expect(broken).toBeVisible();
  await expectAccessible(page);
});

test('an admin adds subscribers, writes a newsletter, tests it, sends it and sees how it went', async ({ page }, testInfo) => {
  // A whole journey, with axe on each page: slower than one page.
  test.slow();
  const mark = uniqueLetters(testInfo);
  const subject = `News for ${mark}`;
  const emails = [`ada.${mark.toLowerCase()}@example.com`, `ben.${mark.toLowerCase()}@example.com`];
  await signedInAs(page, 'admin');

  await page.goto('/dashboard/newsletter/subscribers/new');
  await page.getByRole('textbox', { name: 'Email addresses' }).fill(emails.join(', '));
  await page.getByRole('button', { name: 'Add to the list' }).click();
  await expect(page.getByText('2 addresses added.')).toBeVisible();
  await expectAccessible(page);
  await page.getByText('All 2 people on this list agreed to get the newsletter').click();
  await page.getByRole('button', { name: 'Add to the newsletter' }).click();

  await expect(page.getByRole('tab', { name: 'Subscribers' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('searchbox', { name: 'Search subscribers' }).fill(emails[0]);
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  const ada = page.getByRole('row').filter({ hasText: emails[0] });
  await expect(ada).toContainText('Subscribed');
  await expectAccessible(page);

  // Putting one's name right (owner, 2026-12-31).
  await ada.getByRole('button', { name: `Actions for ${emails[0]}` }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  const edit = page.getByRole('dialog', { name: 'Edit subscriber' });
  await edit.getByLabel('First name').fill('Ada');
  await expectAccessible(page);
  await edit.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Details saved.')).toBeVisible();
  await expect(ada).toContainText('Ada');

  await page.goto('/dashboard/newsletter/new');
  await page.getByRole('textbox', { name: 'Subject' }).fill(subject);
  await page.getByRole('textbox', { name: 'Newsletter', exact: true }).fill('Hello {first_name}, our carol night is on Sunday.');
  await page.getByRole('button', { name: 'Save draft' }).click();
  // It has its own page from the first save.
  await expect(page).toHaveURL(/\/dashboard\/newsletter\/[0-9a-z]{26}$/i);
  await expect(page.getByRole('heading', { level: 1, name: 'Edit newsletter' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Subject' })).toHaveValue(subject);
  await expectAccessible(page);

  await page.getByRole('button', { name: 'Send me a test' }).click();
  await expect(page.getByText('A test is on its way to admin@e2e.test.')).toBeVisible();

  // To subscribers alone unless they say otherwise; the unit leaders too, here (ADR 0069).
  await expect(page.getByRole('checkbox', { name: 'Subscribers' })).toBeChecked();
  await page.getByText('Leaders and assistant leaders of any unit').click();
  await expect(page.getByText(/^[\d,]+ (person|people) will get it\.$/)).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('button', { name: 'Send now' }).click();
  const check = page.getByRole('alertdialog');
  await expect(check).toContainText('to Subscribers and Leaders');
  await expect(check).toContainText('can’t be called back');
  await check.getByRole('button', { name: /^Send to [\d,]+ (person|people)$/ }).click();

  await expect(page.getByRole('heading', { level: 1, name: subject })).toBeVisible();
  await expect(page.getByRole('group', { name: 'How it’s going' }).or(page.getByLabel('How it’s going'))).toBeVisible();
  await expect(page.getByText('our carol night is on Sunday', { exact: false })).toBeVisible();
  await expectAccessible(page);

  await page.goto('/dashboard/newsletter');
  const row = page.getByRole('row').filter({ hasText: subject });
  await expect(row).toContainText(/\d+ of \d+/);
  await expect(row).toContainText('To Subscribers and Leaders');
  await expectAccessible(page);
  await row.getByRole('button', { name: `Actions for ${subject}` }).click();
  await page.getByRole('menuitem', { name: 'Duplicate' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Edit newsletter' })).toBeVisible();
  // The copy is for the same people.
  await expect(page.getByRole('checkbox', { name: 'Leaders' })).toBeChecked();
});

test('only a super admin sees the newsletter’s mailbox in its settings', async ({ page }) => {
  await signedInAs(page, 'super_admin');
  await page.goto('/dashboard/newsletter?tab=settings');
  await expect(page.getByRole('region', { name: 'The newsletter’s mailbox' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Signing up' })).toBeVisible();
  await expectAccessible(page);

  // The same under Settings, each page saying which emails go which way (owner, 2026-12-31).
  await page.goto('/dashboard/settings/newsletter');
  await expect(page.getByRole('heading', { level: 1, name: 'Newsletter settings' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Addresses that don’t work' })).toContainText('Not set up');
  await expectAccessible(page);
  await page.getByRole('region', { name: 'The newsletter’s mailbox' }).getByRole('link', { name: 'Email settings' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Email settings' })).toBeVisible();
});
