import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { choose, expectAccessible, signedInAs } from './fixtures.js';

// Phase G (spec 12): Analytics and the reports, for admins and Follow-up
// leaders. Read-only, so every project runs the charts.

test('a Follow-up leader reads Analytics, opens a chart’s numbers and changes the period', async ({
  page,
}) => {
  await signedInAs(page, 'leader');
  await page.goto('/dashboard/analytics');

  await expect(page.getByRole('region', { name: 'The period at a glance' })).toBeVisible();
  const load = page.getByRole('figure', { name: 'Who follows up how many' });
  // The chart is drawn after the page, named by its one-sentence summary.
  await expect(load.getByRole('img', { name: /has the most/ })).toBeVisible();
  await load.getByText('Show the numbers').click();
  await expect(load.getByRole('table').getByRole('rowheader', { name: 'Wale Worker' })).toBeVisible();

  const answered = page.waitForResponse(
    (response) => response.url().includes('/analytics?weeks=4') && response.ok(),
  );
  await choose(page, page, 'Period', 'Last 4 weeks');
  await answered;
  await expect(page.getByRole('button', { name: /Last 4 weeks/ })).toBeVisible();
  await expectAccessible(page);
});

test('a Follow-up member can’t open Analytics or Reports', async ({ page }) => {
  await signedInAs(page, 'worker');
  for (const url of ['/dashboard/analytics', '/dashboard/reports']) {
    await page.goto(url);
    await expect(
      page.getByRole('heading', { level: 1, name: 'You don’t have access to this page' }),
    ).toBeVisible();
  }
});

test('an admin downloads the first-timer report as Excel and the member report as PDF', async ({ page }) => {
  // Reports are limited to 10 a minute per account; the desktop projects
  // cover Chromium and WebKit downloads for the shared admin.
  test.skip(test.info().project.name.startsWith('Mobile'), 'the desktop projects download the reports');
  await signedInAs(page, 'admin');
  await page.goto('/dashboard/reports');

  const firstTimers = page.getByRole('region', { name: 'First timers' });
  let downloading = page.waitForEvent('download');
  await firstTimers.getByRole('button', { name: 'Download Excel' }).click();
  let download = await downloading;
  expect(download.suggestedFilename()).toMatch(/^First timers \d{4}-\d{2}-\d{2} to \d{4}-\d{2}-\d{2}\.xlsx$/);
  // An Excel file is a zip: it starts "PK", and holds at least its headings.
  const workbook = await readFile(await download.path());
  expect(workbook.subarray(0, 2).toString()).toBe('PK');
  expect(workbook.length).toBeGreaterThan(1000);

  const members = page.getByRole('region', { name: 'Members' });
  downloading = page.waitForEvent('download');
  await members.getByRole('button', { name: 'Download PDF' }).click();
  download = await downloading;
  // The members as they are today (phase O): one date, no range.
  expect(download.suggestedFilename()).toMatch(/^Members \d{4}-\d{2}-\d{2}\.pdf$/);
  expect((await readFile(await download.path())).subarray(0, 5).toString()).toBe('%PDF-');
  await expectAccessible(page);
});
