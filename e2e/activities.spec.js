import { expect, test } from '@playwright/test';
import { addPerson, choose, expectAccessible, lagosDay, signedInAs, typeDay, uniqueLetters, uniquePhone } from './fixtures.js';

// Activities (round 3A, phase 3): a Follow-up member records a call, books a
// visit for tomorrow, sees it on Home, moves it and cancels it; the leader
// they booked with hears of it in the bell and sees it on Calls and visits.

test('a member records a call, books a visit for tomorrow, moves it and cancels it; the leader hears of it', async ({
  page,
  browser,
  request,
}, testInfo) => {
  // Two people's sessions and a dozen saves: WebKit needs more than the default minute.
  test.slow();
  const firstName = uniqueLetters(testInfo);
  const name = `${firstName} Booking`;
  const person = await addPerson(request, 'worker', {
    first_name: firstName,
    last_name: 'Booking',
    phone: uniquePhone(testInfo).national,
  });
  const tomorrow = lagosDay(1);
  const later = lagosDay(2);

  // 1. Record a call: reached. They're no longer "Not contacted" but "Contact made" (phase C).
  await signedInAs(page, 'worker');
  await page.goto(`/dashboard/first-timers/${person.id}`);
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  // Their status sits in the navy banner at the top, the region named by their name (design A).
  const summary = page.getByRole('region', { name, exact: true });
  await expect(summary).toContainText('Not contacted');
  // On a phone the record box sits under the cards. The page appears whole, the welcome and
  // bookings loaded with the person, so nothing above the box moves once the name shows:
  // asked once, not waited for.
  expect(await page.getByRole('region', { name: 'Welcome', exact: true }).textContent()).toContain('Not welcomed yet');
  expect(await page.getByRole('region', { name: 'Booked' }).textContent()).toContain('Nothing booked.');
  const record = page.getByRole('form', { name: 'Record what happened' });
  await record.getByRole('radiogroup', { name: 'How' }).getByText('Call', { exact: true }).click();
  await expect(record.getByRole('radio', { name: 'Call' })).toBeChecked();
  await record.getByRole('radiogroup', { name: 'Outcome' }).getByText('Reached', { exact: true }).click();
  await expect(record.getByRole('radio', { name: 'Call' })).toBeChecked();
  await record.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Recorded.', { exact: true })).toBeVisible();
  await expect(summary).toContainText('Contact made');
  await expect(summary).not.toContainText('Not contacted');

  // 2. Book a visit for tomorrow at 10:00 am, with the leader too (times on the 12-hour clock, phase O).
  const booked = page.getByRole('region', { name: 'Booked' });
  await booked.getByRole('button', { name: 'Book', exact: true }).click();
  const book = page.getByRole('dialog', { name: 'Book a call or visit' });
  await book.getByRole('radiogroup', { name: 'Call or visit' }).getByText('Visit', { exact: true }).click();
  await typeDay(page, book, 'Day', tomorrow.typed);
  await choose(book, page, 'Time', '10:00 am');
  await choose(book, page, 'Who', 'Chidi Leader');
  await page.keyboard.press('Escape');
  await book.getByRole('button', { name: 'Book', exact: true }).click();
  await expect(page.getByText('Booked.', { exact: true })).toBeVisible();
  await expect(booked).toContainText(`Visit on ${tomorrow.shown}, 10:00 am`);
  // Who does it, in the order their accounts were made (the seed makes the leader first).
  await expect(booked).toContainText('With Chidi Leader and Wale Worker');

  // It's on Home under tomorrow's visits.
  await page.goto('/dashboard');
  const today = page.getByRole('region', { name: 'Today' });
  await expect(today.getByRole('list', { name: /^Tomorrow’s visits/ })).toContainText(name);
  await expectAccessible(page);

  // 3. The leader sees it in the bell, opens it, and finds it on Calls and visits.
  const leaderContext = await browser.newContext(testInfo.project.use);
  const leader = await leaderContext.newPage();
  await signedInAs(leader, 'leader');
  await leader.goto('/dashboard');
  await leader.getByRole('button', { name: /^Notifications, \d+ unread$/ }).click();
  const bell = leader.getByRole('dialog', { name: 'Notifications' });
  await bell
    .getByRole('link', {
      name: new RegExp(`^Wale Worker booked you to visit ${name} on ${tomorrow.shown}, 10:00 am\\.`),
    })
    .click();
  await expect(leader.getByRole('heading', { level: 1, name })).toBeVisible();
  await expect(leader).toHaveURL(new RegExp(`/dashboard/first-timers/${person.id}$`));
  await leader.goto('/dashboard/calls-and-visits?tab=upcoming');
  await expect(leader.getByRole('heading', { level: 1, name: 'Calls and visits' })).toBeVisible();
  await expect(leader.getByRole('table', { name: 'Calls and visits coming up' })).toContainText(name);
  await expectAccessible(leader);
  await leaderContext.close();

  // 4. Move it to the day after, at 11:00 am; then cancel it, saying why.
  await page.goto(`/dashboard/first-timers/${person.id}`);
  await booked.getByRole('button', { name: 'Move', exact: true }).click();
  const move = page.getByRole('dialog', { name: 'Move the visit' });
  await typeDay(page, move, 'Day', later.typed);
  await choose(move, page, 'Time', '11:00 am');
  await move.getByLabel('Why').fill('She asked for the day after.');
  await move.getByRole('button', { name: 'Move', exact: true }).click();
  await expect(page.getByText('Moved.', { exact: true })).toBeVisible();
  await expect(booked).toContainText(`Visit on ${later.shown}, 11:00 am`);

  await booked.getByRole('button', { name: 'Cancel', exact: true }).click();
  const cancel = page.getByRole('dialog', { name: 'Cancel the visit?' });
  await cancel.getByLabel('Why').fill('She’s travelling.');
  await cancel.getByRole('button', { name: 'Cancel the visit' }).click();
  await expect(page.getByText('Cancelled.', { exact: true })).toBeVisible();
  await expect(booked).toContainText('Nothing booked.');
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await expect(timeline).toContainText(`Wale Worker moved the visit to ${later.shown}, 11:00 am.`);
  await expect(timeline).toContainText(`Wale Worker cancelled the visit booked for ${later.shown}.`);
});
