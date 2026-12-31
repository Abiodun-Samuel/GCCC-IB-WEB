import { expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config.js';
import { addPerson, choose, expectAccessible, lagosDay, seeded, signedInAs, uniqueLetters, uniquePhone } from './fixtures.js';

/** The hour birthday emails go: 8:00 am, until notifications.spec.js's journey makes it 1:00 pm. */
const SEND_HOUR = '(8:00 am|1:00 pm)';

test('a person added with a birthday shows it on their page (2F item 5)', async ({ page }, testInfo) => {
  const firstName = uniqueLetters(testInfo);
  const phone = uniquePhone(testInfo);
  await signedInAs(page, 'worker');

  await page.goto('/dashboard/first-timers/new');
  await expect(page.getByRole('heading', { level: 1, name: 'Add a first timer' })).toBeVisible();
  await page.getByRole('radiogroup', { name: 'How they came in' }).getByText('Evangelism', { exact: true }).click();
  await page.getByLabel('First name').fill(firstName);
  await page.getByLabel('Last name').fill('Birthday');
  await page.getByLabel('Phone', { exact: true }).fill(phone.national);
  await page.getByLabel('Area').fill('Bodija');
  await page.getByRole('radiogroup', { name: 'Gender' }).getByText('Female', { exact: true }).click();
  await page.getByRole('button', { name: /^Day/ }).click();
  await page.getByRole('option', { name: '7', exact: true }).click();
  await page.getByRole('button', { name: /^Month/ }).click();
  await page.getByRole('option', { name: 'March', exact: true }).click();
  await page.getByText('They agreed to be contacted', { exact: true }).click();
  await page.getByRole('button', { name: 'Add first timer' }).click();

  await expect(page.getByRole('heading', { level: 1, name: `${firstName} Birthday` })).toBeVisible();
  // The birthday is one of the banner's facts, the region named by their name (design A).
  await expect(page.getByRole('region', { name: `${firstName} Birthday`, exact: true })).toContainText('7 March');
  await expectAccessible(page);
});

test('the templates list shows the birthday greeting, sent by itself, with Reset and no Delete (2F item 5; round C2, spec 18.7)', async ({ page }) => {
  await signedInAs(page, 'leader');

  await page.goto('/dashboard/messages?tab=templates');
  const table = page.getByRole('table', { name: 'Templates' });
  const row = table.getByRole('row').filter({ hasText: 'Birthday greeting' });
  // The birthday greeting's automation emails it by default (ADR 0034).
  await expect(row).toContainText('Sent by itself');
  await expectAccessible(page);

  await row.getByRole('button', { name: 'Actions for Birthday greeting' }).click();
  await expect(page.getByRole('menuitem', { name: 'Reset to the default' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Delete' })).toHaveCount(0);
});

test('a personal birthday email shows on the list and under Personal emails, to read, change and take back (ADR 0059)', async ({ page, request }, testInfo) => {
  const firstName = uniqueLetters(testInfo);
  const name = `${firstName} Celebrant`;
  const { typed } = lagosDay(3);
  await addPerson(request, 'admin', {
    first_name: firstName,
    last_name: 'Celebrant',
    phone: uniquePhone(testInfo).national,
    email: `${firstName.toLowerCase()}@e2e.test`,
    birth_day: Number(typed.slice(0, 2)),
    birth_month: Number(typed.slice(2, 4)),
  });
  await signedInAs(page, 'admin');
  await page.goto('/dashboard/birthdays');
  await expect(page.getByText(new RegExp(`Birthday emails go at ${SEND_HOUR} on the day`))).toBeVisible();

  // The days ahead, whichever month they fall in, and the one just added by name.
  await choose(page, page, 'Days$', 'Next 7 days');
  await expect(page.getByRole('heading', { level: 2, name: 'Next 7 days' })).toBeVisible();
  await expect(page).toHaveURL(/when=next_7_days/);
  await page.getByRole('searchbox', { name: 'Search birthdays' }).fill(firstName);
  await page.getByRole('searchbox', { name: 'Search birthdays' }).press('Enter');
  const row = page.getByRole('table', { name: 'Birthdays in the next 7 days' }).getByRole('row').filter({ hasText: name });
  await expect(row).toContainText('General');
  expect(page.url()).not.toContain(firstName);
  await expectAccessible(page);

  await row.getByRole('button', { name: `Actions for ${name}` }).click();
  await page.getByRole('menuitem', { name: 'Write a personal email' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Personal birthday email' })).toBeVisible();
  const subject = page.getByRole('textbox', { name: 'Subject' });
  await expect(subject).not.toHaveValue('');
  await subject.fill('Happy birthday from all of us, {first_name}');
  await page.getByRole('button', { name: 'Save', exact: true }).click();

  // Back on the list as it was: Personal emails keeps every one of them.
  await expect(page).toHaveURL(/when=next_7_days/);
  await page.getByRole('tab', { name: 'Personal emails' }).click();
  await page.getByRole('searchbox', { name: 'Search personal emails' }).fill(firstName);
  await page.getByRole('searchbox', { name: 'Search personal emails' }).press('Enter');
  const email = page.getByRole('table', { name: 'Personal emails: waiting' }).getByRole('row').filter({ hasText: name });
  await expect(email).toContainText(`Happy birthday from all of us, ${firstName}`);
  await expect(email).toContainText('Written by Ada Admin');
  await expectAccessible(page);

  await email.getByRole('button', { name: `View the email for ${name}` }).click();
  const dialog = page.getByRole('dialog', { name: `${name}’s birthday email` });
  await expect(dialog).toContainText(new RegExp(`Goes on .* at ${SEND_HOUR}\\.`));
  await expect(dialog.getByRole('link', { name: 'Change it' })).toBeVisible();
  await expectAccessible(page);
  await dialog.getByRole('button', { name: 'Close' }).click();

  await email.getByRole('button', { name: `Actions for ${name}` }).click();
  await page.getByRole('menuitem', { name: 'Use the general email' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Use the general email' }).click();
  await expect(page.getByText(`${firstName} gets the general email.`)).toBeVisible();
  await expect(page.getByText('No one matches')).toBeVisible();
});

test('a personal email for their next birthday shows on this year’s, to change or take back (ADR 0061)', async ({ page, request }, testInfo) => {
  const firstName = uniqueLetters(testInfo);
  const name = `${firstName} Earlier`;
  // Yesterday: this year's birthday has gone, so what's written now is for the next.
  const { typed } = lagosDay(-1);
  const person = await addPerson(request, 'admin', {
    first_name: firstName,
    last_name: 'Earlier',
    phone: uniquePhone(testInfo).national,
    email: `${firstName.toLowerCase()}@e2e.test`,
    birth_day: Number(typed.slice(0, 2)),
    birth_month: Number(typed.slice(2, 4)),
  });
  const written = await request.put(`${E2E_API_URL}/people/${person.id}/birthday-message`, {
    headers: { Authorization: `Bearer ${seeded().admin.token}`, Accept: 'application/json' },
    data: { subject: 'Happy birthday, {first_name}', body_html: '<p>We thank God for you.</p>' },
  });
  expect(written.ok()).toBeTruthy();

  await signedInAs(page, 'admin');
  await page.goto(`/dashboard/birthdays?month=${typed.slice(4)}-${typed.slice(2, 4)}`);
  await expect(page.getByRole('tab', { name: /^Personal emails.*waiting/ })).toBeVisible();
  await page.getByRole('searchbox', { name: 'Search birthdays' }).fill(firstName);
  await page.getByRole('searchbox', { name: 'Search birthdays' }).press('Enter');
  const row = page.getByRole('row').filter({ hasText: name });
  await expect(row).toContainText('Personal');
  await expect(row).toContainText('For their next birthday');
  await expect(row).toContainText('Written by Ada Admin');
  await expectAccessible(page);

  await row.getByRole('button', { name: `View the email for ${name}` }).click();
  const dialog = page.getByRole('dialog', { name: `${name}’s birthday email` });
  await expect(dialog.getByRole('link', { name: 'Change it' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close' }).click();

  await row.getByRole('button', { name: `Actions for ${name}` }).click();
  await expect(page.getByRole('menuitem', { name: 'Change the personal email' })).toBeVisible();
  await page.getByRole('menuitem', { name: 'Use the general email' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Use the general email' }).click();
  await expect(page.getByText(`${firstName} gets the general email.`)).toBeVisible();
  await expect(row).not.toContainText('For their next birthday');
});
