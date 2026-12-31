import { expect, test } from '@playwright/test';
import { expectAccessible, signedInAs } from './fixtures.js';

// Phase E (ADR 0036): My profile → Email notifications. Every project shares
// one church, so each turns a kind of email off and on again for an account
// of its own, and no two projects ever change the same one.
const WHO = {
  chromium: 'worker',
  webkit: 'leader',
  'Mobile Safari': 'admin',
  'Mobile Chrome': 'first_timer',
};

test('someone turns "Your day and summaries" off and on again, and the choice is kept', async ({
  page,
}, testInfo) => {
  await signedInAs(page, WHO[testInfo.project.name]);
  await page.goto('/dashboard/profile');

  const section = page.getByRole('region', { name: 'Email notifications' });
  for (const kind of ['Your people', 'Church notices', 'Your day and summaries', 'Your units']) {
    await expect(section.getByRole('switch', { name: kind })).toBeChecked();
  }
  await expect(
    section.getByText('Emails about signing in and about your own account always come.'),
  ).toBeVisible();
  await expectAccessible(page);

  const digests = section.getByRole('switch', { name: 'Your day and summaries' });
  await section.getByText('Your day and summaries', { exact: true }).click();
  await expect(page.getByText('Email choices saved')).toBeVisible();
  await expect(digests).not.toBeChecked();

  await page.reload();
  await expect(digests).not.toBeChecked();
  await expect(section.getByRole('switch', { name: 'Your people' })).toBeChecked();

  await section.getByText('Your day and summaries', { exact: true }).click();
  await expect(digests).toBeChecked();
  await page.reload();
  await expect(digests).toBeChecked();
});
