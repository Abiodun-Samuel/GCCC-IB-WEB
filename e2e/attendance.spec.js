import { expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config.js';
import { addPerson, choose, expectAccessible, lagosDay, seeded, signedInAs, uniqueLetters, uniquePhone } from './fixtures.js';

// Attendance (phase O, ADR 0045; the service counts, renamed and reworked):
// an usher records how many came, men, women and children and how many
// joined online, and the unit's leader finalises it. A first timer's visits
// are recorded by hand on their page. Each project uses one-off services of
// its own, held today, so the four never share attendance.

/** A one-off service today for this project alone, onsite or online. */
async function aServiceToday(request, name, mode = 'onsite') {
  const { typed } = lagosDay(0);
  const response = await request.post(`${E2E_API_URL}/services`, {
    headers: { Authorization: `Bearer ${seeded().admin.token}`, Accept: 'application/json' },
    data: {
      name,
      kind: 'one_off',
      mode,
      held_on: `${typed.slice(4)}-${typed.slice(2, 4)}-${typed.slice(0, 2)}`,
      starts_at: '00:00',
    },
  });
  expect(response.status()).toBe(201);
}

/** Types a number into one of the dialog's steppers (an optional one's name ends “(optional)”). */
async function enter(dialog, label, number) {
  const field = dialog.getByRole('textbox', { name: new RegExp(`^${label}\\b`) });
  await field.fill(number);
  await field.blur();
}

test('an usher records attendance and their leader finalises it', async ({ page, browser, request }, testInfo) => {
  test.setTimeout(120_000);
  const service = `Vigil ${uniqueLetters(testInfo)}`.slice(0, 60);
  await aServiceToday(request, service);

  await signedInAs(page, 'usher');
  await page.goto('/dashboard/attendance');
  await expect(page.getByRole('heading', { level: 1, name: 'Attendance' })).toBeVisible();
  // Choosing the unit that records attendance is the admins'.
  await expect(page.getByRole('button', { name: 'Change the unit' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Record attendance' }).click();
  const dialog = page.getByRole('dialog', { name: 'Record attendance' });
  await choose(dialog, page, 'Service', service);
  await enter(dialog, 'Men', '41');
  await enter(dialog, 'Women', '63');
  await enter(dialog, 'Children', '21');
  await expect(dialog.getByRole('status', { name: 'In person' })).toHaveText('125');
  await enter(dialog, 'Online', '30');
  await expectAccessible(page);
  await dialog.getByRole('button', { name: 'Save attendance' }).click();
  await expect(page.getByText('Attendance recorded')).toBeVisible();

  const card = page.getByRole('article', { name: service });
  await expect(card).toContainText('155');
  await expect(card).toContainText('Open');
  await expect(card).toContainText('Recorded by Uche Usher.');
  // A member may correct it, not finalise it.
  const actions = new RegExp(`^Actions for ${service},`);
  await card.getByRole('button', { name: actions }).click();
  await expect(page.getByRole('menuitem')).toHaveText(['Edit']);
  await page.keyboard.press('Escape');
  await expectAccessible(page);

  const context = await browser.newContext(testInfo.project.use);
  const leader = await context.newPage();
  await signedInAs(leader, 'ushering_leader');
  await leader.goto('/dashboard/attendance');
  const theirs = leader.getByRole('article', { name: service });
  await theirs.getByRole('button', { name: actions }).click();
  await leader.getByRole('menuitem', { name: 'Finalise' }).click();
  await leader.getByRole('alertdialog').getByRole('button', { name: 'Finalise' }).click();
  await expect(leader.getByText('Attendance finalised')).toBeVisible();
  await expect(theirs).toContainText('Finalised by Simi Steward.');
  await context.close();

  // Final: the usher has nothing left to change.
  await page.reload();
  await expect(card).toContainText('Final');
  await expect(card.getByRole('button', { name: actions })).toHaveCount(0);
});

test('an online service asks only how many joined, and the admin reads the statistics', async ({ page, request }, testInfo) => {
  const service = `Online prayer ${uniqueLetters(testInfo)}`.slice(0, 60);
  await aServiceToday(request, service, 'online');

  await signedInAs(page, 'admin');
  await page.goto('/dashboard/attendance');
  await page.getByRole('button', { name: 'Record attendance' }).click();
  const dialog = page.getByRole('dialog', { name: 'Record attendance' });
  await choose(dialog, page, 'Service', service);
  await expect(dialog.getByText('An online service: record how many joined.')).toBeVisible();
  await expect(dialog.getByRole('textbox', { name: 'Men', exact: true })).toHaveCount(0);
  await enter(dialog, 'Online', '87');
  await dialog.getByRole('button', { name: 'Save attendance' }).click();
  await expect(page.getByText('Attendance recorded')).toBeVisible();
  const card = page.getByRole('article', { name: new RegExp(`^${service}`) });
  await expect(card).toContainText('87');
  await expect(card).toContainText('Online');

  await page.getByRole('link', { name: 'Statistics' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Attendance statistics' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Attendance at a glance' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Each service' })).toContainText(service);
  await expectAccessible(page);
});

test('Media’s leader can’t open the attendance', async ({ page }) => {
  await signedInAs(page, 'media_leader');
  for (const url of ['/dashboard/attendance', '/dashboard/attendance/statistics']) {
    await page.goto(url);
    await expect(page.getByRole('heading', { level: 1, name: 'You don’t have access to this page' })).toBeVisible();
  }
});

test('an admin records a first timer’s first visit on their page, and takes it back', async ({ page, request }, testInfo) => {
  const family = uniqueLetters(testInfo);
  const service = `Visit day ${family}`.slice(0, 60);
  await aServiceToday(request, service);
  const ada = await addPerson(request, 'admin', { first_name: 'Ada', last_name: family, phone: uniquePhone(testInfo).e164 });

  await signedInAs(page, 'admin');
  await page.goto(`/dashboard/first-timers/${ada.id}`);
  const visits = page.getByRole('region', { name: 'Visits', exact: true });
  await expect(visits).toContainText('0 of 5');
  await visits.getByRole('button', { name: 'Record a visit' }).click();
  const dialog = page.getByRole('dialog', { name: 'Record a visit' });
  await expect(dialog.getByText('Which service did Ada come to?')).toBeVisible();
  await choose(dialog, page, 'Service', service);
  await expectAccessible(page);
  await dialog.getByRole('button', { name: 'Record visit' }).click();
  await expect(page.getByText('Visit recorded')).toBeVisible();

  await expect(visits).toContainText('1 of 5');
  const recorded = visits.getByRole('list', { name: 'Visits recorded' });
  await expect(recorded).toContainText(service);
  await expect(recorded).toContainText('First visit');
  await expect(page.getByText(`Came to ${service} on ${lagosDay(0).day}: their first visit.`)).toBeVisible();

  await recorded.getByRole('button', { name: /^Take back the visit on/ }).click();
  await page.getByRole('alertdialog', { name: 'Take back this visit?' }).getByRole('button', { name: 'Take back' }).click();
  await expect(page.getByText('Visit taken back')).toBeVisible();
  await expect(visits).toContainText('0 of 5');
  await expect(visits).toContainText('No visits recorded yet.');
});
