import { expect, test } from '@playwright/test';
import { addPerson, choose, expectAccessible, memberIdByName, signedInAs, uniqueLetters, uniquePhone } from './fixtures.js';

test('a worker adds a first timer and is warned on a second try with the same phone', async ({ page }, testInfo) => {
  const firstName = uniqueLetters(testInfo);
  const phone = uniquePhone(testInfo);
  await signedInAs(page, 'worker');

  await page.goto('/dashboard/first-timers');
  await expect(page.getByRole('heading', { level: 1, name: 'First timers' })).toBeVisible();
  // Other journeys add people for Wale as they run; a search keeps Kemi on the first page.
  await page.getByLabel('Search first timers').fill('Kemi Bello');
  await page.getByLabel('Search first timers').press('Enter');
  await expect(page.getByRole('table', { name: 'First timers' })).toContainText('Kemi Bello');
  await expectAccessible(page);

  await page.getByRole('main').getByRole('link', { name: 'Add a first timer' }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Add a first timer' })).toBeVisible();
  await page.getByRole('radiogroup', { name: 'How they came in' }).getByText('Evangelism', { exact: true }).click();
  await page.getByLabel('First name').fill(firstName);
  await page.getByLabel('Last name').fill('Okafor');
  await page.getByLabel('Phone', { exact: true }).fill(phone.national);
  await page.getByLabel('Area').fill('Bodija');
  await page.getByRole('radiogroup', { name: 'Gender' }).getByText('Female', { exact: true }).click();
  await page.getByText('They agreed to be contacted', { exact: true }).click();
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Add first timer' }).click();

  // The toast shows as the save succeeds, while the person's page is still loading.
  await expect(page.getByText('First timer added')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: `${firstName} Okafor` })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Timeline' })).toContainText('Added by Wale Worker (evangelism).');
  await expectAccessible(page);

  // The same phone again: the form says who added them, with a link to them.
  await page.goto('/dashboard/first-timers/new');
  await page.getByLabel('Phone', { exact: true }).fill(phone.national);
  await page.getByLabel('Area').click();
  await expect(page.getByText(/Already added by Wale Worker on/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open their page' })).toBeVisible();
  await expectAccessible(page);
});

test('a Follow-up leader finds a first timer by phone, reassigns them and marks "Declined follow-up"', async ({ page, request }, testInfo) => {
  const firstName = uniqueLetters(testInfo);
  const phone = uniquePhone(testInfo);
  await addPerson(request, 'leader', { first_name: firstName, last_name: 'Stop', phone: phone.e164 });
  await signedInAs(page, 'leader');

  await page.goto('/dashboard/first-timers');
  await page.getByLabel('Search first timers').fill(phone.national);
  await page.getByLabel('Search first timers').press('Enter');
  const table = page.getByRole('table', { name: 'First timers' });
  await expect(table.getByRole('row')).toHaveCount(2);
  await table.getByRole('link', { name: `${firstName} Stop` }).click();
  await expect(page.getByRole('heading', { level: 1, name: `${firstName} Stop` })).toBeVisible();

  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Reassign' }).click();
  const reassign = page.getByRole('dialog', { name: `Reassign ${firstName} Stop` });
  await choose(reassign, page, 'Assign to', 'Wale Worker');
  await expectAccessible(page);
  await reassign.getByRole('button', { name: 'Reassign' }).click();
  await expect(page.getByText('Reassigned to Wale Worker.')).toBeVisible();

  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Declined follow-up' }).click();
  const stop = page.getByRole('dialog', { name: 'Declined follow-up' });
  await stop.getByLabel('Note').fill('Asked on the phone');
  await stop.getByRole('button', { name: 'Mark “Declined follow-up”' }).click();
  await expect(page.getByText('Marked “Declined follow-up”.')).toBeVisible();

  const timeline = page.getByRole('region', { name: 'Timeline' });
  await expect(timeline).toContainText('Reassigned from Chidi Leader to Wale Worker by Chidi Leader.');
  await expect(timeline).toContainText('Chidi Leader marked them “Declined follow-up”.');
  await expect(timeline).toContainText('Asked on the phone');
  await expect(page.getByRole('region', { name: `${firstName} Stop`, exact: true })).toContainText('Declined follow-up');
  // Nobody calls or messages someone who declined (phase C).
  // Exact: the menu's "Calls and visits" isn't a call.
  await expect(page.getByRole('link', { name: 'Call', exact: true })).toHaveCount(0);
  await expectAccessible(page);
});

test('a Follow-up leader reminds whoever follows a first timer up, once a day, and they hear of it', async ({ browser, page, request }, testInfo) => {
  const firstName = uniqueLetters(testInfo);
  // Added by Wale, so he follows them up.
  const person = await addPerson(request, 'worker', { first_name: firstName, last_name: 'Remind', phone: uniquePhone(testInfo).e164 });
  await signedInAs(page, 'leader');

  await page.goto(`/dashboard/first-timers/${person.id}`);
  await expect(page.getByRole('heading', { level: 1, name: `${firstName} Remind` })).toBeVisible();
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Send a reminder' }).click();
  const reminder = page.getByRole('dialog', { name: `Send a reminder about ${firstName}` });
  await expect(reminder).toContainText(`To: Wale Worker (follows ${firstName} up)`);
  await reminder.getByLabel(/^Note/).fill('Please call before Sunday');
  await expectAccessible(page);
  await reminder.getByRole('button', { name: 'Send reminder' }).click();
  await expect(page.getByText('Reminder sent to Wale Worker.')).toBeVisible();

  // One a day: the row now says who sent it, and can't be chosen.
  await page.getByRole('button', { name: 'More' }).click();
  await expect(page.getByRole('menuitem', { name: 'Reminded today by Chidi Leader' })).toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('Escape');
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await expect(timeline).toContainText('Chidi Leader reminded Wale Worker to follow them up.');
  await expect(timeline).toContainText('Please call before Sunday');

  const context = await browser.newContext(testInfo.project.use);
  const wale = await context.newPage();
  await signedInAs(wale, 'worker');
  await wale.goto('/dashboard/notifications');
  const notice = wale.getByRole('main').getByRole('link', { name: new RegExp(`^Chidi Leader reminded you to follow up ${firstName} Remind\\.`) });
  await expect(notice).toBeVisible();
  await notice.click();
  await expect(wale.getByRole('heading', { level: 1, name: `${firstName} Remind` })).toBeVisible();
  await expect(wale.getByRole('region', { name: 'Timeline' })).toContainText('Please call before Sunday');
  await context.close();
});

test('an admin deletes a first timer after typing their first name', async ({ page, request }, testInfo) => {
  const firstName = uniqueLetters(testInfo);
  const person = await addPerson(request, 'admin', { first_name: firstName, last_name: 'Gone', phone: uniquePhone(testInfo).e164 });
  await signedInAs(page, 'admin');

  await page.goto(`/dashboard/first-timers/${person.id}`);
  await expect(page.getByRole('heading', { level: 1, name: `${firstName} Gone` })).toBeVisible();
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Delete permanently' }).click();

  const dialog = page.getByRole('alertdialog', { name: `Delete ${firstName} Gone for good?` });
  await expect(dialog.getByRole('button', { name: 'Delete' })).toBeDisabled();
  await dialog.getByLabel(`Type ${firstName} to confirm`).fill(firstName);
  await expectAccessible(page);
  await dialog.getByRole('button', { name: 'Delete' }).click();

  await expect(page).toHaveURL(/\/dashboard\/first-timers$/);
  await expect(page.getByText(`${firstName} Gone deleted.`)).toBeVisible();
});

test('deactivating a worker hands their people to someone else', async ({ page, request }, testInfo) => {
  // E2eSeeder's per-project worker: "Leaving Mobile Safari" for the Mobile Safari project.
  const name = `Leaving ${testInfo.project.name.replace(/\b[a-z]/g, (letter) => letter.toUpperCase())}`;
  await signedInAs(page, 'admin');

  // Their sign-in page, under Members (phase O).
  await page.goto(`/dashboard/members/${await memberIdByName(request, 'admin', name)}/account`);
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  await page.getByRole('button', { name: 'Deactivate' }).click();
  const dialog = page.getByRole('alertdialog', { name: `Deactivate ${name}?` });
  await expect(dialog).toContainText(`${name} has 1 open person. Choose who takes them over.`);
  await choose(dialog, page, 'Hand them to', 'Wale Worker');
  await expectAccessible(page);
  await dialog.getByRole('button', { name: 'Deactivate' }).click();

  await expect(page.getByText(`${name} deactivated. Their 1 person was handed over.`)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reactivate' })).toBeVisible();
});

test('an admin downloads a first timer’s data', async ({ page, request }, testInfo) => {
  const firstName = uniqueLetters(testInfo);
  const person = await addPerson(request, 'admin', { first_name: firstName, last_name: 'Data', phone: uniquePhone(testInfo).e164 });
  await signedInAs(page, 'admin');
  await page.goto(`/dashboard/first-timers/${person.id}`);
  await expect(page.getByRole('heading', { level: 1, name: `${firstName} Data` })).toBeVisible();

  await page.getByRole('button', { name: 'More' }).click();
  const downloading = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'Download PDF' }).click();
  const download = await downloading;

  expect(download.suggestedFilename()).toMatch(new RegExp(`^${firstName} Data - data - \\d{4}-\\d{2}-\\d{2}\\.pdf$`));
});
