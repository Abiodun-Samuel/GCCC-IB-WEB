import { expect, test } from '@playwright/test';
import { addPerson, expectAccessible, signedInAs, uniqueLetters, uniquePhone } from './fixtures.js';

// WhatsApp, sent by hand (round C2, ADR 0034): the app opens WhatsApp with the
// words in, and records only what the member says they sent. WhatsApp opens in a new tab; it never reaches the
// real wa.me here.

/** Answers WhatsApp's links in this context with a blank page, so no test leaves the machine. */
const keepWhatsAppHere = (context) =>
  context.route('https://wa.me/**', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<title>WhatsApp</title>' }));

test('a Follow-up leader sends someone a WhatsApp message from their phone and says so', async ({ page, request }, testInfo) => {
  const family = uniqueLetters(testInfo);
  const person = await addPerson(request, 'leader', { first_name: 'Ada', last_name: family, phone: uniquePhone(testInfo).e164 });
  await keepWhatsAppHere(page.context());
  await signedInAs(page, 'leader');

  await page.goto(`/dashboard/first-timers/${person.id}`);
  await page.getByRole('group', { name: 'Actions' }).getByRole('button', { name: 'Message' }).click();
  const dialog = page.getByRole('dialog', { name: 'Message Ada' });
  // No email: WhatsApp is the only way, so there's nothing to choose.
  await expect(dialog.getByRole('radiogroup', { name: 'Send by' })).toHaveCount(0);
  await expectAccessible(page);

  const open = dialog.getByRole('link', { name: 'Open WhatsApp' });
  await open.click();
  await expect(dialog.getByText('Write the message.')).toBeVisible();

  await dialog.getByRole('textbox', { name: 'Message', exact: true }).fill('Hello Ada, see you on Sunday.');
  await expect(open).toHaveAttribute('href', /^https:\/\/wa\.me\/234\d+\?text=Hello%20Ada%2C%20see%20you%20on%20Sunday\.$/);
  const whatsApp = page.waitForEvent('popup');
  await open.click();
  await (await whatsApp).close();

  const asking = page.getByRole('dialog', { name: 'Did you send it?' });
  await expect(asking).toContainText('Say yes once your WhatsApp message to Ada has gone.');
  await asking.getByRole('button', { name: 'Yes, I sent it' }).click();
  await expect(page.getByText('Recorded on Ada’s timeline')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Timeline' })).toContainText('WhatsApp message sent by Chidi Leader.');
  await expectAccessible(page);
});

test('a WhatsApp message to two people is a checklist: each opened, ticked Sent or skipped, and gone from Today once done', async ({ page, request }, testInfo) => {
  const family = uniqueLetters(testInfo);
  for (const first_name of ['Bisi', 'Chuka']) {
    await addPerson(request, 'worker', { first_name, last_name: family, phone: uniquePhone(testInfo).e164 });
  }
  await signedInAs(page, 'worker');

  await page.goto('/dashboard/first-timers');
  await page.getByLabel('Search first timers').fill(family);
  await page.getByLabel('Search first timers').press('Enter');
  const table = page.getByRole('table', { name: 'First timers' });
  await expect(table.getByRole('row')).toHaveCount(3);
  // The tick boxes' names are visually hidden; their labels wrap the boxes people see.
  await table.locator('label', { hasText: `Select Bisi ${family}` }).click();
  await table.locator('label', { hasText: `Select Chuka ${family}` }).click();
  await page.getByRole('region', { name: 'Selected people' }).getByRole('button', { name: 'Send email' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'New message' })).toBeVisible();
  await page.getByRole('radiogroup', { name: 'Send by' }).getByText('WhatsApp', { exact: true }).click();
  await page.getByRole('textbox', { name: 'Message', exact: true }).fill('Hi {first_name}, we’d love to see you again.');
  await expect(page.getByRole('region', { name: 'Preview for Bisi' })).toContainText('Hi Bisi, we’d love to see you again.');
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Make the checklist' }).click();

  await expect(page.getByText('Checklist made. Send each one from here.')).toBeVisible();
  const rows = page.getByRole('table', { name: 'Who to send it to' });
  // Each row opens WhatsApp with that person's own words.
  await expect(rows.getByRole('link', { name: `WhatsApp Bisi ${family}` })).toHaveAttribute('href', /^https:\/\/wa\.me\/234\d+\?text=Hi%20Bisi%2C%20/);
  await expectAccessible(page);

  // Until it's done, it's on Today.
  const checklist = page.url();
  await page.goto('/dashboard');
  await expect(page.getByRole('region', { name: 'Today' })).toContainText('To send by hand');

  await page.goto(checklist);
  await rows.getByRole('button', { name: `Mark sent to Bisi ${family}` }).click();
  await expect(page.getByText(`Marked sent to Bisi ${family}`)).toBeVisible();
  await rows.getByRole('button', { name: `Skip Chuka ${family}` }).click();
  await expect(page.getByText(`Skipped Chuka ${family}`)).toBeVisible();
  await expect(rows.getByRole('button', { name: /Mark sent/ })).toHaveCount(0);

  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening)/ })).toBeVisible();
  await expect(page.getByText('To send by hand')).toHaveCount(0);
});
