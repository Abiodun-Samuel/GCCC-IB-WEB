import { expect, test } from '@playwright/test';
import { expectAccessible } from './fixtures.js';

// Phase P: how the church uses people's details, one page linked from the
// website and from each form that asks for them. Read-only.

test('a visitor reads the privacy page from a form, without losing what they typed', async ({ page, context }) => {
  await page.goto('/forms?tab=prayer');
  // The page's own form: the footer's newsletter asks for a first name too.
  const form = page.getByRole('main');
  await form.getByLabel('First name').fill('Ada');

  const opening = context.waitForEvent('page');
  await form.getByRole('link', { name: 'How we use your details (opens in a new tab)' }).click();
  const privacy = await opening;

  await expect(privacy).toHaveURL(/\/privacy$/);
  await expect(privacy.getByRole('heading', { level: 1 })).toBeVisible();
  await expectAccessible(privacy);
  await expect(form.getByLabel('First name')).toHaveValue('Ada');
});

test('a link to the site shares the church’s name and words', async ({ request, baseURL }) => {
  const html = await (await request.get(baseURL)).text();

  expect(html).toContain('<meta property="og:title" content="GCCC Ibadan"');
  expect(html).toContain('<meta property="og:description" content="GCCC Ibadan: a family rooted');
});
