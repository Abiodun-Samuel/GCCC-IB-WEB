import { expect, test } from '@playwright/test';
import { expectAccessible, signedInAs, uniqueLetters } from './fixtures.js';

// The verse of the day and the Home sermons (phase M, ADR 0043). The projects
// share one church, so none chooses a day's verse: an admin adds one, hides it
// and deletes it, so it leaves no verse behind for another journey.

/** Where a verse is from: a book, chapter and verse, and the Bible's name. */
const SOURCE = /[A-Z][a-z]+ \d+:\d+/;

test('a visitor reads the verse of the day on the homepage, and a member on their Home, above the sermons', async ({ page }) => {
  await page.goto('/');
  const band = page.getByRole('region', { name: 'Verse of the day' });
  await band.scrollIntoViewIfNeeded();
  await expect(band.getByRole('figure')).toContainText(SOURCE);

  await signedInAs(page, 'usher');
  await page.goto('/dashboard');
  await expect(page.getByRole('region', { name: 'Verse of the day' }).getByRole('figure')).toContainText(SOURCE);
  const sermons = page.getByRole('region', { name: 'Sermons' });
  await expect(sermons.getByRole('link', { name: /Light for the Path/ })).toBeVisible();
  await expectAccessible(page);
});

test('an admin adds a verse, hides it and deletes it', async ({ page }, testInfo) => {
  const mark = uniqueLetters(testInfo);
  await signedInAs(page, 'admin');
  await page.goto('/dashboard/verses');
  await expect(page.getByRole('table', { name: 'Verses' })).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('button', { name: 'Add a verse' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add a verse' });
  await dialog.getByLabel('Reference').fill(`Psalm 100:1 ${mark}`);
  await dialog.getByLabel('Words').fill('Make a joyful noise unto the LORD, all ye lands.');
  await dialog.getByRole('button', { name: 'Add verse' }).click();
  await expect(page.getByText('Verse added')).toBeVisible();

  await page.getByRole('searchbox', { name: 'Search verses' }).fill(mark);
  await page.getByRole('searchbox', { name: 'Search verses' }).press('Enter');
  const row = page.getByRole('table', { name: 'Verses' }).getByRole('row').filter({ hasText: mark });
  const actions = row.getByRole('button', { name: `Actions for Psalm 100:1 ${mark}` });
  await actions.click();
  await page.getByRole('menuitem', { name: 'Hide' }).click();
  await expect(row).toContainText('Hidden');
  await actions.click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete verse' }).click();
  await expect(page.getByText('No verse matches')).toBeVisible();
});
