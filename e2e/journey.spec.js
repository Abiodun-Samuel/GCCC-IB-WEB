import { expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config.js';
import { expectAccessible, lagosDay, signedInAs, typeDay, uniqueLetters, uniquePhone } from './fixtures.js';

// The journey (phase C): a first timer from the form has a two-week visit
// due; a Follow-up leader records a reached visit and invites them back,
// pauses their follow-up while they travel, resumes it, and makes them a
// member.

test('a Follow-up leader takes a form first timer from their two-week visit to being a member', async ({
  page,
  request,
}, testInfo) => {
  // A dozen saves and four dialogs: WebKit needs more than the default minute.
  test.slow();
  const firstName = uniqueLetters(testInfo);
  const name = `${firstName} Journey`;
  const phone = uniquePhone(testInfo);
  const sent = await request.post(`${E2E_API_URL}/public/first-timer-form`, {
    headers: { Accept: 'application/json' },
    data: { first_name: firstName, last_name: 'Journey', phone: phone.national, gender: 'female', email: `${firstName.toLowerCase()}@e2e.test` },
  });
  expect(sent.status()).toBe(201);
  const today = lagosDay(0);
  const visitDue = lagosDay(14);
  const backAround = lagosDay(20);

  // 1. The list says when their visit is due, and so does their page.
  await signedInAs(page, 'leader');
  await page.goto('/dashboard/first-timers');
  await page.getByLabel('Search first timers').fill(phone.national);
  await page.getByLabel('Search first timers').press('Enter');
  const table = page.getByRole('table', { name: 'First timers' });
  await expect(table.getByRole('row')).toHaveCount(2);
  await expect(table).toContainText(`Visit due by ${visitDue.day}`);
  await table.getByRole('link', { name }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  // Design A: their status in the navy banner (named by their name), the visit on the Journey card.
  const banner = page.getByRole('region', { name, exact: true });
  const journey = page.getByRole('region', { name: 'Journey', exact: true });
  await expect(banner).toContainText('Not contacted');
  await expect(journey).toContainText(`Two-week visitDue by ${visitDue.day}`);

  // 2. A reached visit, inviting them back: it's their two-week visit.
  const record = page.getByRole('form', { name: 'Record what happened' });
  await record.getByRole('radiogroup', { name: 'How' }).getByText('Visit', { exact: true }).click();
  await record.getByRole('radiogroup', { name: 'Outcome' }).getByText('Reached', { exact: true }).click();
  await record.getByText('I invited them back to church', { exact: true }).click();
  await expectAccessible(page);
  await record.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Recorded.', { exact: true })).toBeVisible();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await expect(timeline).toContainText('Visit by Chidi Leader: reached, and invited them back.');
  await expect(banner).toContainText('Invited back');
  await expect(journey).toContainText(`Done on ${today.day}`);

  // 3. They travel for a while: follow-up pauses until they're back around.
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Currently travelling' }).click();
  const stop = page.getByRole('dialog', { name: 'Currently travelling' });
  await stop.getByLabel('Note').fill('Away for work for a few weeks.');
  await typeDay(page, stop, 'Back around on', backAround.typed);
  await expectAccessible(page);
  await stop.getByRole('button', { name: 'Mark “Currently travelling”' }).click();
  await expect(page.getByText('Marked “Currently travelling”.')).toBeVisible();
  await expect(banner).toContainText('Currently travelling');
  await expect(page.getByRole('region', { name: 'About', exact: true })).toContainText(`Back around${backAround.day}`);
  await expect(timeline).toContainText(`Chidi Leader marked them “Currently travelling”, back around ${backAround.day}.`);

  // 4. Back early: resumed.
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Resume follow-up' }).click();
  await page.getByRole('dialog', { name: `Resume follow-up for ${name}?` }).getByRole('button', { name: 'Resume follow-up' }).click();
  await expect(page.getByText('Follow-up resumed.')).toBeVisible();
  await expect(banner).not.toContainText('Currently travelling');

  // 5. Clearly one of us: made a member by hand, with a reason.
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Make a member' }).click();
  const integrate = page.getByRole('dialog', { name: `Make ${name} a member` });
  await integrate.getByLabel('Reason').fill('Comes every Sunday; her visits weren’t all recorded.');
  await expectAccessible(page);
  await integrate.getByRole('button', { name: 'Make a member' }).click();
  await expect(page.getByText(`${name} is now a member.`)).toBeVisible();
  await expect(banner).toContainText('New member');
  await expect(banner).toContainText(`Member since${today.day}`);
  await expect(timeline).toContainText('Chidi Leader made them a member.');
  // A member has no more "Make a member", and the follow-up carries on.
  await page.getByRole('button', { name: 'More' }).click();
  await expect(page.getByRole('menuitem', { name: 'Make a member' })).toHaveCount(0);
  await page.keyboard.press('Escape');
});
