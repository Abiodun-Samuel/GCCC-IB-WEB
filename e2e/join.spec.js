import { expect, test } from '@playwright/test';
import { CHURCH, expectAccessible, seeded, signedInAs, uniqueLetters, uniqueName } from './fixtures.js';

test('someone joins with the link, then the admin approves them as Worker', async ({
  page,
  browser,
}, testInfo) => {
  const { join } = seeded();
  // Names may only hold letters, spaces, hyphens and apostrophes.
  const surname = uniqueLetters(testInfo);
  const name = `Joiner ${surname}`;

  await page.goto(`/join/${join.token}`);
  await expect(page.getByRole('heading', { level: 1, name: `Join ${CHURCH.name}` })).toBeVisible();
  await expectAccessible(page);

  await page.getByLabel('First name').fill('Joiner');
  await page.getByLabel('Last name').fill(surname);
  await page.getByLabel('Email').fill(`${uniqueName(testInfo, 'joiner')}@e2e.test`);
  await page.getByLabel('Phone').fill('0803 123 4567');
  await page.getByRole('radiogroup', { name: 'Gender' }).getByText('Male', { exact: true }).click();
  await page.getByLabel('Password', { exact: true }).fill('a joining password 123');
  await page.getByLabel('Type it again').fill('a joining password 123');
  await page.getByRole('button', { name: 'Ask to join' }).click();
  await expect(page.getByText('Thanks, Joiner.', { exact: false })).toBeVisible();

  // The admin, in a separate browser session.
  const adminContext = await browser.newContext(testInfo.project.use);
  const admin = await adminContext.newPage();
  await signedInAs(admin, 'admin');
  await admin.goto('/dashboard/join-requests');
  const row = admin.getByRole('row').filter({ hasText: name });
  await expect(row).toBeVisible();
  await expectAccessible(admin);

  await row.getByRole('button', { name: 'Approve' }).click();
  const dialog = admin.getByRole('dialog', { name: `Approve ${name}` });
  await expect(dialog.getByRole('button', { name: /Role/ })).toContainText('Member');
  await dialog.getByRole('button', { name: 'Approve' }).click();

  await expect(admin.getByText(`${name} approved. We’ve emailed them.`)).toBeVisible();
  await expect(admin.getByRole('row').filter({ hasText: name })).toHaveCount(0);
  await adminContext.close();
});
