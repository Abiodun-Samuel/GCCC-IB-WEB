import { writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { expectAccessible, signedInAs, uniqueLetters, uniquePhone } from './fixtures.js';

test('a worker uploads a file, checks the preview and adds the people', async ({ page }, testInfo) => {
  const surname = uniqueLetters(testInfo);
  const first = uniquePhone(testInfo);
  let second = uniquePhone(testInfo);
  while (second.e164 === first.e164) second = uniquePhone(testInfo);
  const file = testInfo.outputPath('people.csv');
  writeFileSync(
    file,
    [
      'First name,Last name,Phone,Notes',
      `Ada,${surname},${first.national},Met at the market`,
      `Tunde,${surname},${second.national},`,
      `Bola,${surname},12,`,
      // Kemi Bello, seeded for Wale.
      `Kemi,Again,08031110001,`,
    ].join('\r\n'),
  );

  await signedInAs(page, 'worker');
  await page.goto('/dashboard/first-timers/upload');
  await expect(page.getByRole('heading', { level: 1, name: 'Upload first timers' })).toBeVisible();
  await expectAccessible(page);

  await page.locator('input[type="file"]').setInputFiles(file);
  await page.getByText('Everyone in this file agreed to be contacted', { exact: true }).click();
  await page.getByRole('button', { name: 'Upload' }).click();

  await expect(page.getByRole('tab', { name: 'Ready (2)' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Problems (1)' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Already in your church (1)' })).toBeVisible();
  await expect(page.getByText('They’ll be assigned to you, or to the follow-up person a row names.')).toBeVisible();
  await expectAccessible(page);

  // How they came in has no default (phase A): the upload asks.
  await page.getByRole('radiogroup', { name: 'How did they come in?' }).getByText('Outreach', { exact: true }).click();
  await page.getByRole('button', { name: 'Add 2 people' }).click();
  await expect(page.getByText('2 people added.')).toBeVisible();
  await expect(page.getByRole('table', { name: 'First timers' })).toContainText(`Ada ${surname}`);
  await expect(page.getByRole('table', { name: 'First timers' })).toContainText(`Tunde ${surname}`);
});
