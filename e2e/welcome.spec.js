import { writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { addPerson, signedInAs, uniqueLetters, uniquePhone, expectAccessible } from './fixtures.js';

// The first-timer welcome (2E, ADR 0023; phase B, spec 17.1): the form asks
// for an email (phase R, ADR 0054) and welcomes by email at once; anyone added
// by hand or uploaded is "Not welcomed yet" until someone sends it: by
// WhatsApp and says so, or by editing their welcome email and sending it.

/** Sends the public form as a visitor, with their email. */
async function sendForm(page, testInfo, { firstName, email }) {
  await page.goto('/first-timer');
  await page.getByLabel('First name').fill(firstName);
  await page.getByLabel('Last name').fill('Welcome');
  await page.getByLabel('Phone', { exact: true }).fill(uniquePhone(testInfo).national);
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByRole('radiogroup', { name: 'Gender' }).getByText('Female', { exact: true }).click();
  for (let step = 0; step < 3; step += 1) await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText(`Thank you, ${firstName}.`, { exact: false })).toBeVisible();
}

/** Opens the person as the Follow-up leader, found by name. */
async function openAsLeader(browser, testInfo, firstName) {
  const context = await browser.newContext(testInfo.project.use);
  const page = await context.newPage();
  await signedInAs(page, 'leader');
  await page.goto('/dashboard/first-timers');
  await page.getByLabel('Search first timers').fill(firstName);
  await page.getByLabel('Search first timers').press('Enter');
  await page.getByRole('link', { name: `${firstName} Welcome` }).click();
  await expect(page.getByRole('heading', { level: 1, name: `${firstName} Welcome` })).toBeVisible();
  return { page, context };
}

test('a first timer who gives an email is sent the welcome at once', async ({ page, browser }, testInfo) => {
  const firstName = uniqueLetters(testInfo);
  await sendForm(page, testInfo, { firstName, email: `${firstName.toLowerCase()}@e2e.test` });

  const leader = await openAsLeader(browser, testInfo, firstName);
  await expect(leader.page.getByRole('region', { name: 'Welcome', exact: true })).toContainText('Welcome email sent');
  await expect(leader.page.getByRole('region', { name: 'Timeline' })).toContainText('Welcome email sent.');
  await expectAccessible(leader.page);
  await leader.context.close();
});

test('a first timer added with no email waits as "Not welcomed yet" until someone sends it by WhatsApp and says so', async ({ browser, request }, testInfo) => {
  const firstName = uniqueLetters(testInfo);
  await addPerson(request, 'leader', { first_name: firstName, last_name: 'Welcome', phone: uniquePhone(testInfo).e164 });

  const leader = await openAsLeader(browser, testInfo, firstName);
  // WhatsApp opens in a new tab; it never reaches the real wa.me here.
  await leader.context.route('https://wa.me/**', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<title>WhatsApp</title>' }));
  const welcome = leader.page.getByRole('region', { name: 'Welcome', exact: true });
  await expect(welcome).toContainText('Not welcomed yet');
  const whatsApp = welcome.getByRole('link', { name: 'WhatsApp' });
  await expect(whatsApp).toHaveAttribute('href', /^https:\/\/wa\.me\/234\d+\?text=Dear%20/);
  await expectAccessible(leader.page);

  const [tab] = await Promise.all([leader.context.waitForEvent('page'), whatsApp.click()]);
  await tab.close();
  const ask = leader.page.getByRole('alertdialog', { name: 'Did you send it?' });
  await ask.getByRole('button', { name: 'Yes' }).click();

  await expect(welcome).toContainText('Welcomed by WhatsApp by Chidi Leader');
  await expect(leader.page.getByRole('region', { name: 'Timeline' })).toContainText('Welcomed by WhatsApp by Chidi Leader.');
  await leader.context.close();
});

test('an uploaded evangelism contact waits, and the uploader edits their welcome and emails it (phase B)', async ({ page }, testInfo) => {
  const firstName = uniqueLetters(testInfo);
  const file = testInfo.outputPath('evangelism.csv');
  writeFileSync(
    file,
    ['First name,Last name,Phone,Email', `${firstName},Welcome,${uniquePhone(testInfo).national},${firstName.toLowerCase()}@e2e.test`].join('\r\n'),
  );

  await signedInAs(page, 'worker');
  await page.goto('/dashboard/first-timers/upload');
  await page.locator('input[type="file"]').setInputFiles(file);
  await page.getByText('Everyone in this file agreed to be contacted', { exact: true }).click();
  await page.getByRole('button', { name: 'Upload' }).click();
  await expect(page.getByRole('tab', { name: 'Ready (1)' })).toBeVisible();
  await page.getByRole('radiogroup', { name: 'How did they come in?' }).getByText('Evangelism', { exact: true }).click();
  await page.getByRole('button', { name: 'Add 1 person' }).click();
  await expect(page.getByText('1 person added.')).toBeVisible();

  // Nothing went by itself: their welcome waits for the uploader.
  await page.getByRole('table', { name: 'First timers' }).getByRole('link', { name: `${firstName} Welcome` }).click();
  const welcome = page.getByRole('region', { name: 'Welcome', exact: true });
  await expect(welcome).toContainText('Not welcomed yet');
  const theirPage = page.url();
  await welcome.getByRole('button', { name: 'Edit and email' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Send a welcome' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Start from a template/ })).toContainText('Evangelism welcome');
  const preview = page.getByRole('region', { name: `Preview for ${firstName}` });
  // A first timer's welcome carries no sign-in details (phase O).
  await expect(preview).toContainText('It was good to meet you');
  await expect(preview).not.toContainText('sign in');
  await page.getByLabel(/Subject/).fill('So glad we met, {first_name}');
  await expect(preview).toContainText(`So glad we met, ${firstName}`);
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Send now' }).click();

  await expect(page.getByText('Message sent')).toBeVisible();
  await page.goto(theirPage);
  await expect(page.getByRole('heading', { level: 1, name: `${firstName} Welcome` })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Welcome', exact: true })).toContainText('Welcome email sent by Wale Worker');
});

test('the Follow-up leader sends the welcome email from the First timers list, once (ADR 0061)', async ({ browser, request }, testInfo) => {
  const firstName = uniqueLetters(testInfo);
  const noEmail = `${firstName}b`;
  const person = await addPerson(request, 'leader', {
    first_name: firstName,
    last_name: 'Welcome',
    phone: uniquePhone(testInfo).e164,
    email: `${firstName.toLowerCase()}@e2e.test`,
  });
  await addPerson(request, 'leader', { first_name: noEmail, last_name: 'Welcome', phone: uniquePhone(testInfo).e164 });

  const context = await browser.newContext(testInfo.project.use);
  const page = await context.newPage();
  await signedInAs(page, 'leader');
  await page.goto('/dashboard/first-timers');
  await page.getByLabel('Search first timers').fill(firstName);
  await page.getByLabel('Search first timers').press('Enter');
  const table = page.getByRole('table', { name: 'First timers' });
  const row = table.getByRole('row').filter({ hasText: `${firstName} Welcome` });
  await expect(table.getByRole('row')).toHaveCount(3);

  // One with no email has nothing to send in their menu.
  await table.getByRole('button', { name: `Actions for ${noEmail} Welcome` }).click();
  await expect(page.getByRole('menuitem').first()).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Send welcome email' })).toHaveCount(0);
  await page.keyboard.press('Escape');

  await table.locator('label', { hasText: `Select ${firstName} Welcome` }).click();
  const bar = page.getByRole('region', { name: 'Selected people' });
  await expect(bar).toContainText('1 selected');
  await bar.getByRole('button', { name: 'Send welcome' }).click();
  const ask = page.getByRole('alertdialog', { name: `Send ${firstName} Welcome the welcome email?` });
  await expectAccessible(page);
  await ask.getByRole('button', { name: 'Send welcome' }).click();
  await expect(page.getByText(`Welcome email on its way to ${firstName} Welcome.`)).toBeVisible();
  // The buttons went with the tick; the keyboard's place is the bar's box.
  await expect(bar.getByRole('checkbox', { name: 'Select all on this page' })).toBeFocused();

  // Sent once: it's no longer offered for them.
  await row.getByRole('button', { name: `Actions for ${firstName} Welcome` }).click();
  await expect(page.getByRole('menuitem').first()).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Send welcome email' })).toHaveCount(0);
  await page.keyboard.press('Escape');

  await page.goto(`/dashboard/first-timers/${person.id}`);
  await expect(page.getByRole('region', { name: 'Welcome', exact: true })).toContainText('Welcome email sent by Chidi Leader');
  await context.close();
});
