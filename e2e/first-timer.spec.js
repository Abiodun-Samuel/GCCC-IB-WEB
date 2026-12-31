import { expect, test } from '@playwright/test';
import { CHURCH, choose, expectAccessible, signedInAs, uniqueLetters, uniquePhone } from './fixtures.js';

test('a first timer goes through the form a step at a time and lands with someone (2D item 4)', async ({ page, browser }, testInfo) => {
  const firstName = uniqueLetters(testInfo);
  const phone = uniquePhone(testInfo);

  await page.goto('/first-timer');
  await expect(page.getByRole('heading', { level: 1, name: `Welcome to ${CHURCH.name}` })).toBeVisible();
  await expect(page.getByRole('progressbar', { name: 'Step 1 of 4' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'About you' })).toBeVisible();
  await expectAccessible(page);

  await page.getByLabel('First name').fill(firstName);
  await page.getByLabel('Last name').fill('Visitor');
  await page.getByLabel('Phone').fill(phone.national);
  await page.getByLabel('Email', { exact: true }).fill(`${firstName.toLowerCase()}@e2e.test`);
  // Gender is required here: Next stays on the step and says so.
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('radiogroup', { name: 'Gender' }).getByText('Choose one.')).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'About you' })).toBeVisible();
  await page.getByRole('radiogroup', { name: 'Gender' }).getByText('Male', { exact: true }).click();

  for (const next of ['Where you live', 'Your visit', 'Next steps']) {
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByRole('heading', { level: 2, name: next })).toBeFocused();
  }
  await expect(page.getByRole('progressbar', { name: 'Step 4 of 4' })).toBeVisible();
  await expect(
    page.getByText(`By sending this form you agree that ${CHURCH.name} may contact you by phone, WhatsApp and email.`, { exact: false }),
  ).toBeVisible();
  await page.getByLabel('Prayer request').fill('Pray for my new job');
  await page.getByRole('button', { name: 'Send' }).click();

  await expect(page.getByText(`Thank you, ${firstName}. Someone from ${CHURCH.name} will be in touch soon.`)).toBeVisible();
  await expectAccessible(page);

  // The Follow-up leader finds them, already given to someone.
  const context = await browser.newContext(testInfo.project.use);
  const leader = await context.newPage();
  await signedInAs(leader, 'leader');
  await leader.goto('/dashboard/first-timers');
  await leader.getByLabel('Search first timers').fill(firstName);
  await leader.getByLabel('Search first timers').press('Enter');
  await leader.getByRole('link', { name: `${firstName} Visitor` }).click();
  await expect(leader.getByRole('region', { name: 'Timeline' })).toContainText('Came in through the first-timer form and was assigned to');
  await expect(leader.getByRole('region', { name: 'First-timer answers' })).toContainText('Pray for my new job');
  await expectAccessible(leader);
  await context.close();
});

test('an admin sees the form’s link and QR code, hides a question and adds one of the church’s own (2D item 4)', async ({ page, browser }, testInfo) => {
  await signedInAs(page, 'admin');
  await page.goto('/dashboard/settings/first-timer-form');
  await expect(page.getByRole('heading', { level: 1, name: 'First-timer form' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'QR code for GCCC Ibadan’s first-timer form' })).toBeVisible();
  await expectAccessible(page);

  // Every project shares one church, so only one project changes its questions.
  test.skip(testInfo.project.name !== 'chromium', 'The question switches are changed by the chromium project only.');

  const occupation = page.getByRole('group', { name: 'Occupation' });
  await occupation.getByText('Shown', { exact: true }).click();
  // Optional, so the other projects' visitors, sending at the same time, aren't held up by it.
  await page.getByRole('button', { name: 'Add a question' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add a question' });
  await dialog.getByLabel('Question').fill('Which service did you attend?');
  await choose(dialog, page, 'Section', 'About you');
  await dialog.getByText('Required', { exact: true }).click();
  await dialog.getByRole('button', { name: 'Add question' }).click();
  await expect(page.getByRole('group', { name: 'Which service did you attend?' })).toBeVisible();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Form saved')).toBeVisible();

  const visitor = await browser.newPage();
  await visitor.goto('/first-timer');
  await expect(visitor.getByLabel('Which service did you attend? (optional)')).toBeVisible();
  await expect(visitor.getByLabel('Email', { exact: true })).toBeVisible();
  await expect(visitor.getByLabel('Occupation')).toHaveCount(0);
  await visitor.close();

  await occupation.getByText('Shown', { exact: true }).click();
  await page.getByRole('button', { name: 'Actions for Which service did you attend?' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Form saved').first()).toBeVisible();
  await expect(page.getByRole('group', { name: 'Which service did you attend?' })).toHaveCount(0);
});


test('on a phone, the step’s buttons stay at the bottom of the screen (2D final review)', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 375, height: 700 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.goto('/first-timer');
  await expect(page.getByRole('heading', { level: 2, name: 'About you' })).toBeVisible();

  // "About you" is longer than the screen; Next is in reach without scrolling down to it.
  await expect(page.getByRole('button', { name: 'Next' })).toBeInViewport();
  await page.getByLabel('First name').focus();
  await expect(page.getByRole('button', { name: 'Next' })).toBeInViewport();
  await context.close();
});
