import { expect, test } from '@playwright/test';
import { addPerson, expectAccessible, signedInAs, uniqueLetters, uniquePhone } from './fixtures.js';

// Round 2C, the owner's feedback before phase 3: the sectioned first-timer
// form and its thanks, Follow-up's tabs and row actions, recording what
// happened, stopping and resuming follow-up (phase C), and email messages.

test('the first-timer form is a section per step, marks what can be skipped, and thanks with the church’s links', async ({ page }, testInfo) => {
  const firstName = uniqueLetters(testInfo);

  await page.goto('/first-timer');
  await expect(page.getByRole('heading', { level: 2, name: 'About you' })).toBeVisible();
  // Email is required, for the welcome sent after the form (phase R, ADR 0054).
  await expect(page.getByLabel('Email', { exact: true })).toBeVisible();
  await expect(page.getByText('We’ll send your welcome here.')).toBeVisible();
  await expectAccessible(page);
  await page.getByLabel('First name').fill(firstName);
  await page.getByLabel('Last name').fill('Sections');
  await page.getByLabel('Phone', { exact: true }).fill(uniquePhone(testInfo).national);
  await page.getByLabel('Email', { exact: true }).fill(`${firstName.toLowerCase()}@e2e.test`);
  await page.getByRole('radiogroup', { name: 'Gender' }).getByText('Female', { exact: true }).click();

  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Where you live' })).toBeVisible();
  await expect(page.getByLabel('City or town')).toBeVisible();
  await expect(page.getByText(/Do you live in/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Your visit' })).toBeVisible();
  // Back keeps what they typed.
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByLabel('First name')).toHaveValue(firstName);
  for (let step = 0; step < 3; step += 1) await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Next steps' })).toBeVisible();
  await expect(page.getByText('Prayer request (optional)')).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Send' }).click();

  await expect(page.getByText(`Thank you, ${firstName}.`, { exact: false })).toBeVisible();
  const stayConnected = page.getByRole('region', { name: 'Stay connected' });
  // The seeded church's website and its five social links, each in a new tab.
  await expect(stayConnected.getByRole('link')).toHaveText(['Website', 'Facebook', 'Instagram', 'YouTube', 'TikTok', 'Telegram']);
  await expect(stayConnected.getByRole('link', { name: 'Website' })).toHaveAttribute('href', 'https://gcccibadan.com/');
  await expect(stayConnected.getByRole('link', { name: 'Telegram' })).toHaveAttribute('href', 'https://t.me/gcccibadan');
  for (const link of await stayConnected.getByRole('link').all()) await expect(link).toHaveAttribute('target', '_blank');
  await expectAccessible(page);
});

test('First timers filters by how they came, and each row has its actions', async ({ page }) => {
  await signedInAs(page, 'leader');
  await page.goto('/dashboard/first-timers');

  await expect(page.getByRole('heading', { level: 1, name: 'First timers' })).toBeVisible();
  await page.getByRole('search', { name: 'Find first timers' }).getByRole('button', { name: /How they came/ }).click();
  await page.getByRole('option', { name: 'Evangelism' }).click();
  await expect(page).toHaveURL(/source=evangelism/);

  // Other journeys add people as they run; a search keeps Kemi on the first page.
  await page.getByLabel('Search first timers').fill('Kemi Bello');
  await page.getByLabel('Search first timers').press('Enter');
  const table = page.getByRole('table', { name: 'First timers' });
  await table.getByRole('button', { name: 'Actions for Kemi Bello' }).click();
  await expect(page.getByRole('menuitem', { name: 'Open' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Reassign' })).toBeVisible();
  await expectAccessible(page);
  await page.keyboard.press('Escape');
});

test('the assigned worker records what happened, then marks them not reachable and resumes them', async ({ page, request }, testInfo) => {
  const firstName = uniqueLetters(testInfo);
  const person = await addPerson(request, 'worker', { first_name: firstName, last_name: 'Feedback', phone: uniquePhone(testInfo).e164 });
  await signedInAs(page, 'worker');
  await page.goto(`/dashboard/first-timers/${person.id}`);
  await expect(page.getByRole('heading', { level: 1, name: `${firstName} Feedback` })).toBeVisible();

  // Round 3A: "Record what happened" replaced the feedback box.
  const record = page.getByRole('form', { name: 'Record what happened' });
  await record.getByRole('radiogroup', { name: 'How' }).getByText('Call', { exact: true }).click();
  await record.getByRole('radiogroup', { name: 'Outcome' }).getByText('Reached', { exact: true }).click();
  await record.getByLabel('What happened (optional)').fill('Called her; she’ll come on Sunday.');
  await record.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Recorded.')).toBeVisible();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await expect(timeline).toContainText('Call by Wale Worker: reached.');
  await expect(timeline).toContainText('Called her; she’ll come on Sunday.');

  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Not reachable' }).click();
  const stop = page.getByRole('dialog', { name: 'Not reachable' });
  await stop.getByLabel('Note').fill('The number rings out.');
  await stop.getByRole('button', { name: 'Mark “Not reachable”' }).click();
  await expect(page.getByText('Marked “Not reachable”.')).toBeVisible();

  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Resume follow-up' }).click();
  await page
    .getByRole('dialog', { name: `Resume follow-up for ${firstName} Feedback?` })
    .getByRole('button', { name: 'Resume follow-up' })
    .click();
  await expect(page.getByText('Follow-up resumed.')).toBeVisible();
  await expect(timeline).toContainText('Wale Worker resumed their follow-up.');
  await expectAccessible(page);
});

test('a Follow-up leader ticks someone on First timers and emails them now', async ({ page, request }, testInfo) => {
  const firstName = uniqueLetters(testInfo);
  await addPerson(request, 'leader', {
    first_name: firstName,
    last_name: 'Emailed',
    phone: uniquePhone(testInfo).e164,
    email: `${firstName.toLowerCase()}@e2e.test`,
  });
  await signedInAs(page, 'leader');

  await page.goto('/dashboard/first-timers');
  await page.getByLabel('Search first timers').fill(`${firstName} Emailed`);
  await page.getByLabel('Search first timers').press('Enter');
  const table = page.getByRole('table', { name: 'First timers' });
  await expect(table.getByRole('row')).toHaveCount(2);
  // The tick box's name is visually hidden; its label wraps the box people see.
  await table.locator('label', { hasText: `Select ${firstName} Emailed` }).click();
  const bar = page.getByRole('region', { name: 'Selected people' });
  await expect(bar).toContainText('1 selected');
  await bar.getByRole('button', { name: 'Send email' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'New message' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'To' })).toContainText(`${firstName} Emailed`);
  await page.getByLabel('Subject').fill('Welcome, {first_name}');
  await page.getByRole('textbox', { name: 'Message' }).click();
  await page.keyboard.type('We were glad to meet you.');
  await expect(page.getByRole('region', { name: `Preview for ${firstName}` })).toContainText(`Welcome, ${firstName}`);
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Send now' }).click();

  await expect(page.getByText('Message sent')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome, {first_name}' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Who it went to' })).toContainText(`${firstName} Emailed`);
  await expectAccessible(page);
});

test('a "Stop these emails" link that isn’t ours says it doesn’t work', async ({ page }) => {
  await page.goto('/emails/stop?token=not-a-real-token');

  await expect(page.getByRole('heading', { level: 1, name: 'This link doesn’t work' })).toBeVisible();
  await expectAccessible(page);
});
