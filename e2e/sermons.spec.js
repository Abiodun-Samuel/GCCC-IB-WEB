import { expect, test } from '@playwright/test';
import { choose, expectAccessible, signedInAs } from './fixtures.js';

// Phase K: sermons (owner, 2026-12-11, items 8, 10 and 14), from a made-up
// channel (YOUTUBE_SOURCE=fake), fetched once in the global setup. Every
// project shares one library, so an admin's changes are ones any order of
// runs leaves the same. Phase S: by day; two of the channel's videos went out
// live on a Tuesday evening and were published the next day.

test('an admin fetches the sermons now, puts one on the homepage and changes its day', async ({ page }, testInfo) => {
  test.slow();
  await signedInAs(page, 'admin');
  await page.goto('/dashboard/sermons');
  await expect(page.getByRole('heading', { level: 1, name: 'Sermons' })).toBeVisible();

  const fetchNow = page.getByRole('button', { name: 'Fetch now' });
  await fetchNow.click();
  // Wait for this fetch, not the last one's words: the button is busy until it answers.
  await expect(fetchNow).not.toHaveAttribute('aria-busy', 'true');
  await expect(page.getByText(/Last fetched .*: \d+ new, \d+ removed\./)).toBeVisible();

  await page.getByLabel('Search sermons').fill('Light for the Path');
  await page.getByLabel('Search sermons').press('Enter');
  const table = page.getByRole('table', { name: 'Sermons' });
  // The old list has it too, and stays until the search answers: one row means it has. A menu
  // opened before that would close as the rows change.
  await expect(table.getByRole('link')).toHaveCount(1);
  await expect(table.getByRole('link', { name: 'Light for the Path' })).toBeVisible();
  await table.getByRole('button', { name: 'Actions for Light for the Path' }).click();
  const feature = page.getByRole('menuitem', { name: 'Put on the homepage' });
  if (await feature.isVisible()) await feature.click();
  else await page.keyboard.press('Escape');
  await expect(table.getByText('On the homepage')).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('tab', { name: 'Playlists' }).click();
  await expect(page.getByRole('table', { name: 'Playlists' }).getByText('Sunday messages')).toBeVisible();

  // Its day (phase S): moved to Other days, then back to its date's. Every project shares one
  // library, so only one project changes it.
  test.skip(testInfo.project.name !== 'chromium', 'A sermon’s day is changed by the chromium project only.');
  await page.getByRole('tab', { name: 'Sermons' }).click();
  await expect(table.getByRole('link', { name: 'Light for the Path' })).toBeVisible();
  const changeDay = async (choice) => {
    await table.getByRole('button', { name: 'Actions for Light for the Path' }).click();
    await page.getByRole('menuitem', { name: 'Change day' }).click();
    const dialog = page.getByRole('dialog', { name: 'Change the day of Light for the Path' });
    await dialog.getByText(choice, { exact: true }).click();
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();
  };
  await changeDay('Other days');
  await expect(table.getByText('Other days (changed)')).toBeVisible();
  await changeDay('From its date');
  await expect(table.getByText('Sunday services', { exact: true })).toBeVisible();
});

test('a visitor finds the sermons on the homepage, filters the library and plays one', async ({ browser, baseURL }) => {
  test.slow();
  const visitor = await browser.newContext({ baseURL });
  const page = await visitor.newPage();
  await page.goto('/');
  const sermons = page.getByRole('region', { name: 'Latest Sermons' });
  await sermons.scrollIntoViewIfNeeded();
  await expect(sermons.getByRole('link', { name: /^Watch now, / })).toBeVisible();
  await sermons.getByRole('link', { name: 'All sermons' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Sermons' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Latest' })).toBeVisible();
  // By day (phase S), then by playlist.
  await expect(page.getByRole('region', { name: 'Sunday services' })).toBeVisible();
  const tuesday = page.getByRole('region', { name: 'Tuesday services' });
  await expect(tuesday).toBeVisible();
  await expect(page.getByRole('region', { name: 'Sunday messages' })).toBeVisible();
  await expectAccessible(page);

  await tuesday.getByRole('link', { name: 'See all Tuesday services' }).click();
  await expect(page).toHaveURL(/[?&]day=tuesday/);
  await expect(page.getByRole('list', { name: 'Sermons found' }).getByRole('link', { name: 'Prayer Changes Things' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByRole('region', { name: 'Latest' })).toBeVisible();

  await choose(page, page, 'Year', '2025');
  await expect(page).toHaveURL(/[?&]year=2025/);
  const found = page.getByRole('list', { name: 'Sermons found' });
  await found.getByRole('link', { name: 'Crossover Night' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Crossover Night' })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Play Crossover Night' }).click();
  await expect(page.locator('iframe[title="Crossover Night"]')).toHaveAttribute('src', /^https:\/\/www\.youtube-nocookie\.com\/embed\/fakeSermonA\?/);
  await visitor.close();
});
