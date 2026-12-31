import { writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { choose, expectAccessible, projectSlug, signedInAs, uniqueLetters } from './fixtures.js';

// An email to a list of addresses (the owner, 2026-12-29, ADR 0064): typed and from a file,
// checked before it goes, one email each. Email is written to the log here, never sent.

test('an admin types some addresses, uploads the rest, and emails the list', async ({ page }, testInfo) => {
  test.slow();
  const mark = `${projectSlug(testInfo)}.${uniqueLetters(testInfo).toLowerCase()}`;
  const file = testInfo.outputPath('visitors.csv');
  writeFileSync(file, ['Name,First name,Email', `Chi Udo,Chi,chi.${mark}@example.com`, `Dan Oke,Dan,dan.${mark}.example.com`, `Ada Obi,Ada,ada.${mark}@example.com`].join('\r\n'));

  await signedInAs(page, 'admin');
  await page.goto('/dashboard/messages/new');
  await expect(page.getByRole('heading', { level: 1, name: 'New message' })).toBeVisible();
  await choose(page, page, 'Who it goes to', 'A list of emails');

  await page.getByRole('textbox', { name: 'Email addresses' }).fill(`ada.${mark}@example.com; Ben Eze <ben.${mark}@example.com>`);
  await page.getByRole('button', { name: 'Add to the list' }).click();
  await expect(page.getByText('2 addresses added.')).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles(file);
  await expect(page.getByText('1 address added. 1 was on the list already.')).toBeVisible();
  await expect(page.getByText(`dan.${mark}.example.com (row 3)`)).toBeVisible();
  await expect(page.getByText('3 people will get it.')).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('button', { name: `Remove chi.${mark}@example.com` }).click();
  await expect(page.getByText('2 people will get it.')).toBeVisible();
  await page.getByText('All 2 people on this list agreed to be emailed by the church').click();

  await page.getByRole('textbox', { name: /Subject/ }).fill(`Hello {first_name} ${mark}`);
  await page.getByRole('textbox', { name: 'Message' }).click();
  await page.keyboard.type('We meet at 8 on Sunday.');
  await page.getByRole('button', { name: 'Send now' }).click();
  const dialog = page.getByRole('alertdialog', { name: 'Send this to 2 people?' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Send to 2 people' }).click();

  await expect(page).toHaveURL(/\/dashboard\/messages\/[0-9a-z]{26}$/);
  await expect(page.getByText('A list of emails, 2 people')).toBeVisible();
  const table = page.getByRole('table', { name: 'Who it went to' });
  await expect(table).toContainText(`ada.${mark}@example.com`);
  await expect(table).toContainText(`ben.${mark}@example.com`);
  await expect(table.getByText('Sent', { exact: true })).toHaveCount(3);
  await expectAccessible(page);
});

test('the list fits a small phone, a long address and all', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await signedInAs(page, 'admin');
  await page.goto('/dashboard/messages/new');
  await choose(page, page, 'Who it goes to', 'A list of emails');
  const long = `${'a'.repeat(60)}@${'very-long-name-'.repeat(3)}example.com`;
  await page.getByRole('textbox', { name: 'Email addresses' }).fill(`${long} ben@example.com ${'x'.repeat(70)}.example`);
  await page.getByRole('button', { name: 'Add to the list' }).click();
  await expect(page.getByText('2 people will get it.')).toBeVisible();

  const { wide, seen } = await page.evaluate(() => ({ wide: document.documentElement.scrollWidth, seen: document.documentElement.clientWidth }));
  expect(wide).toBeLessThanOrEqual(seen);
});
