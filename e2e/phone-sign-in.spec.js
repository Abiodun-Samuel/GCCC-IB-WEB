import { expect, test } from '@playwright/test';
import { expectAccessible, projectSlug, uniqueLetters } from './fixtures.js';

// Phone-first sign-in (phase B, spec 17.2): a first timer signs in with their
// email and their phone number, must choose their own password before
// anything else, then signs in with it and lands on their Home.

/** E2eSeeder's first timer for each project: firsttimer-<slug>@e2e.test, phone 0803 112 0<n>01. */
const PROJECT_INDEX = { chromium: 0, webkit: 1, 'mobile-safari': 2, 'mobile-chrome': 3 };

async function signIn(page, email, password) {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

test('a first timer signs in with their email and phone, must choose a password, then lands on their Home', async ({ page }, testInfo) => {
  const slug = projectSlug(testInfo);
  const email = `firsttimer-${slug}@e2e.test`;
  const phone = `08031120${PROJECT_INDEX[slug]}01`;
  // A password nobody has used before (it's checked against known leaked passwords).
  const password = `${uniqueLetters(testInfo)}-river-lantern-73`;

  await page.goto('/sign-in');
  await signIn(page, email, phone);

  await expect(page).toHaveURL(/\/choose-password$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Choose your own password' })).toBeVisible();
  await expectAccessible(page);
  // Nothing else opens until they choose one.
  await page.goto('/dashboard/first-timers');
  await expect(page).toHaveURL(/\/choose-password$/);

  await page.getByLabel('Your phone number').fill(phone);
  await page.getByLabel('New password').fill(password);
  await page.getByLabel('Type it again').fill(password);
  await page.getByRole('button', { name: 'Save password' }).click();

  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.getByText('Password changed. Sign in again.')).toBeVisible();
  await signIn(page, email, password);

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening), Tobi$/ })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Your details' })).toContainText(email);
  await expectAccessible(page);
});
