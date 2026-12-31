import { expect, test } from '@playwright/test';
import { expectAccessible, signedInAs } from './fixtures.js';

// Background work (ADR 0057), for super admins. The E2E server runs no
// scheduler, so it hasn't run yet. The tasks and the failed work are the
// church's, shared by the projects running beside each other, so only the
// chromium project changes them; the seeder made two failures, and only the
// second is deleted.

/** The menu's link: in the sidebar, or on phones in the drawer the Menu button opens. */
async function openFromMenu(page, name) {
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Main' });
  if (!(await nav.isVisible())) await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await nav.getByRole('link', { name }).click();
}

test('a super admin opens Background work from the menu and sees the scheduler, the tasks and what failed', async ({ page }) => {
  await signedInAs(page, 'super_admin');
  await page.goto('/dashboard');
  await openFromMenu(page, 'Background work');

  await expect(page.getByRole('heading', { level: 1, name: 'Background work' })).toBeVisible();
  await expect(page.getByText('The scheduler hasn’t run yet. Check the cron job in hPanel.')).toBeVisible();
  const tasks = page.getByRole('table', { name: 'Scheduled tasks' });
  await expect(tasks.getByRole('row').filter({ hasText: 'Send waiting emails' })).toContainText('Every minute');
  const failed = page.getByRole('table', { name: 'Failed work' });
  const news = failed.getByRole('row').filter({ hasText: 'Event news' });
  await expect(news).toContainText('Email to [address] was refused');
  await expect(news).not.toContainText('someone@e2e.test');
  await expectAccessible(page);
});

test('a super admin pauses and resumes a task, and deletes failed work after a check', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium', 'The church’s tasks and failures are changed by the chromium project only.');
  await signedInAs(page, 'super_admin');
  await page.goto('/dashboard/settings/background-work');
  const tasks = page.getByRole('table', { name: 'Scheduled tasks' });
  const cleanUp = tasks.getByRole('row').filter({ hasText: 'Clean up old records' });

  await cleanUp.getByRole('button', { name: 'Actions for Clean up old records' }).click();
  await page.getByRole('menuitem', { name: 'Pause' }).click();
  await expect(page.getByText('Paused “Clean up old records”.')).toBeVisible();
  await expect(cleanUp).toContainText('by Platform Owner');

  await cleanUp.getByRole('button', { name: 'Actions for Clean up old records' }).click();
  await page.getByRole('menuitem', { name: 'Resume' }).click();
  await expect(page.getByText('Resumed “Clean up old records”.')).toBeVisible();
  await expect(cleanUp).toContainText('Next:');

  const failed = page.getByRole('table', { name: 'Failed work' });
  await failed.getByRole('button', { name: 'Actions for Birthdays today' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page.getByRole('alertdialog', { name: 'Delete “Birthdays today”?' }).getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('Deleted “Birthdays today”.')).toBeVisible();
  await expect(failed.getByRole('row').filter({ hasText: 'Birthdays today' })).toHaveCount(0);
  await expect(failed.getByRole('row').filter({ hasText: 'Event news' })).toHaveCount(1);
});

test('an admin can’t open Background work', async ({ page }) => {
  await signedInAs(page, 'admin');
  await page.goto('/dashboard/settings/background-work');
  await expect(page.getByRole('heading', { level: 1, name: 'You don’t have access to this page' })).toBeVisible();
});
