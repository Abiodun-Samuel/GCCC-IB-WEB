import { expect, test } from '@playwright/test';
import { expectAccessible, signedInAs, uniqueLetters } from './fixtures.js';

// Phase I: the church's forms (owner, 2026-12-11, item 7). A visitor sends a
// prayer request from the homepage's quick action; an admin reads it and
// marks it done. One send per project, inside the forms' 5-a-minute limit.

test('a visitor sends a prayer request from the homepage, and an admin reads it and marks it done', async ({ page }, testInfo) => {
  // A visitor's journey and an admin's, with axe on each page: slower than one page.
  test.slow();
  const lastName = uniqueLetters(testInfo);

  await page.goto('/');
  const actions = page.getByRole('region', { name: 'Ask, pray and share' });
  await actions.scrollIntoViewIfNeeded();
  await actions.getByRole('link').nth(1).click();
  await expect(page).toHaveURL(/\/forms\?tab=prayer$/);
  await expect(page.getByRole('tab', { name: 'Prayer request' })).toHaveAttribute('aria-selected', 'true');
  await expectAccessible(page);

  // The page's own form: the footer's newsletter asks for a first name too.
  const form = page.getByRole('main');
  await form.getByLabel('First name').fill('Ada');
  await form.getByLabel('Last name').fill(lastName);
  await form.getByLabel('Phone').fill('0803 123 4567');
  await page.getByLabel('What is your prayer request?').fill('Please pray for my exams.');
  await page.getByRole('button', { name: 'Send prayer request' }).click();
  await expect(page.getByText('Thank you, Ada. Your prayer request has reached the church.')).toBeVisible();

  // The admin, in the same browser: signed in from the next page they open.
  const admin = page;
  await signedInAs(admin, 'admin');
  await admin.goto('/dashboard/form-responses?kind=prayer');
  await admin.getByRole('searchbox', { name: 'Search forms' }).fill(lastName);
  await admin.getByRole('button', { name: 'Search', exact: true }).click();
  const row = admin.getByRole('row').filter({ hasText: lastName });
  await expect(row).toBeVisible();
  await expectAccessible(admin);

  await row.getByRole('link', { name: `Ada ${lastName}` }).click();
  await expect(admin.getByRole('heading', { level: 1, name: `Prayer request from Ada ${lastName}` })).toBeVisible();
  await expect(admin.getByText('Please pray for my exams.')).toBeVisible();
  await admin.getByRole('button', { name: 'Mark as done' }).click();
  await expect(admin.getByText('Marked done.')).toBeVisible();
  await expect(admin.getByRole('button', { name: 'Reopen' })).toBeVisible({ timeout: 15_000 });
  await expectAccessible(admin);
});

test('only admins have the forms in their menu', async ({ page }) => {
  await signedInAs(page, 'leader');
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Forms', exact: true })).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Reach out' }).getByRole('link', { name: 'Share a testimony' })).toHaveAttribute(
    'href',
    '/forms?tab=testimony',
  );
});
