import { expect, test } from '@playwright/test';
import { expectAccessible, PASSWORD, projectSlug, seeded, signedInWith } from './fixtures.js';

/** Opens Home as the worker, with a session of their own that only this journey signs out. */
async function openAsWorker(page, testInfo, which) {
  await signedInWith(page, seeded().sign_out[projectSlug(testInfo)][which]);
  await page.goto('/dashboard');
  await expect(page.getByRole('button', { name: 'Account menu: Wale Worker' })).toBeVisible();
}

test('signing out from the account menu lands on sign-in and says so (2F item 2)', async ({ page }, testInfo) => {
  await openAsWorker(page, testInfo, 'ok');

  await page.getByRole('button', { name: 'Account menu: Wale Worker' }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();

  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.getByText('You’re signed out.')).toBeVisible();
});

test('when signing out can’t reach the server, they stay signed in and are told (2F item 2)', async ({ page }, testInfo) => {
  await openAsWorker(page, testInfo, 'offline');
  await page.route('**/auth/sign-out', (route) => route.abort());

  await page.getByRole('button', { name: 'Account menu: Wale Worker' }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();

  await expect(page.getByText('We couldn’t sign you out. Check your connection and try again.')).toBeVisible();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('button', { name: 'Account menu: Wale Worker' })).toBeVisible();
});

// The Follow-up unit signs in with an emailed code (phase Q, ADR 0048), so the password journey is the usher's.
test('an usher signs in, lands on Home, opens My profile and signs out', async ({ page }) => {
  await page.goto('/sign-in');
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome back' })).toBeVisible();
  await expectAccessible(page);

  await page.getByLabel('Email').fill('usher@e2e.test');
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening), Uche$/ })).toBeVisible();
  await expect(page.getByText('Here’s what’s on at GCCC Ibadan.')).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('button', { name: 'Account menu: Uche Usher' }).click();
  await page.getByRole('menuitem', { name: 'My profile' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'My profile' })).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
});

test('someone in the Follow-up unit is asked for the emailed code after their password (phase Q, ADR 0048)', async ({ page }) => {
  await page.goto('/sign-in');
  await page.getByLabel('Email').fill('worker@e2e.test');
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page).toHaveURL(/\/sign-in\/code$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Check your email' })).toBeVisible();
  await expect(page.getByText('Enter the 6-digit code we sent to worker@e2e.test.')).toBeVisible();
  await expectAccessible(page);
});

test('Forgot password answers an address nobody uses the same way as a real one (round C2, ADR 0034)', async ({ page }, testInfo) => {
  // Two requests per project at most, well inside the per-IP limit of 10 a minute.
  const addresses = [`nobody-${projectSlug(testInfo)}-${Date.now()}@e2e.test`, ...(testInfo.project.name === 'chromium' ? ['worker@e2e.test'] : [])];
  const answers = [];
  for (const address of addresses) {
    await page.goto('/sign-in');
    await page.getByRole('link', { name: 'Forgot your password?' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Forgot your password?' })).toBeVisible();
    await expect(page.getByText('Enter your email and we’ll email you what to do next.')).toBeVisible();
    await expectAccessible(page);

    await page.getByLabel('Email').fill(address);
    await page.getByRole('button', { name: 'Email me' }).click();
    const sent = page.getByRole('status').filter({ hasText: 'with what to do next' });
    await expect(sent).toHaveText(
      `We’ve sent an email to ${address} with what to do next. It can take a few minutes to arrive, so check your spam folder too.`,
    );
    answers.push((await sent.textContent()).replace(address, '{address}'));
  }
  // Nothing on the screen tells an account from no account.
  expect(new Set(answers).size).toBe(1);
  await expectAccessible(page);
});
