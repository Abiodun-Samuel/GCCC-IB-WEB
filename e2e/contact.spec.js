import { expect, test } from '@playwright/test';
import { expectAccessible, signedInAs, uniqueLetters } from './fixtures.js';

// The contact page and its form (owner, 2026-12-30, ADR 0066), and the way to it from the footer.

test('"Join Our Community" goes to where the church is, in the footer, and on to the contact page', async ({ page }) => {
  test.slow();
  await page.goto('/');
  await page.getByRole('link', { name: 'Join Our Community' }).click();

  const visit = page.getByRole('contentinfo').getByRole('region', { name: 'Find Your Way Home' });
  await expect(visit.getByRole('heading', { level: 2, name: 'Find Your Way Home' })).toBeInViewport();
  // Its address is with the other ways to reach it, once (owner, 2026-12-30: "include address to the 'reach us' section").
  await expect(page.getByRole('contentinfo').getByRole('list', { name: 'Reach us' }).getByRole('link', { name: /13 Ayo Oluwole Street/ })).toHaveAttribute('href', /maps/);
  await expect(visit.getByRole('link', { name: /^Get directions/ })).toHaveAttribute('href', /maps/);
  // One map on the page, and the form only on its own page (owner, 2026-12-30).
  await expect(page.locator('iframe')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Send message' })).toHaveCount(0);
  const contact = visit.getByRole('link', { name: 'Contact us' });
  // The card fades in as it comes into view, on a phone after a scroll past the globe: checked once it has.
  await expect
    .poll(() =>
      contact.evaluate((link) => {
        link.scrollIntoView({ block: 'center', behavior: 'instant' });
        return Number(getComputedStyle(link.closest('.relative.z-10')).opacity);
      }),
    )
    .toBeGreaterThan(0.99);
  await expectAccessible(page);

  await contact.click();
  await expect(page.getByRole('heading', { level: 1, name: 'Contact us' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send message' })).toBeVisible();
  // The footer is the same here as everywhere (owner, 2026-12-30: "same footer across board").
  await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Contact us' })).toBeVisible();
  await expect(page.getByRole('contentinfo').getByRole('heading', { name: 'Reach us' })).toBeVisible();
});

/** Whether this is what's under a pointer at its middle. Asked of the page, since WebKit here draws the globe too slowly to wait for stillness. */
const isOnTop = (target) =>
  target.evaluate((element) => {
    element.scrollIntoView({ block: 'center', behavior: 'instant' });
    const { x, y, width, height } = element.getBoundingClientRect();
    return element.contains(document.elementFromPoint(x + width / 2, y + height / 2));
  });

test('nothing of the globe’s covers the footer’s buttons, at any width', async ({ page }) => {
  test.slow();
  for (const width of [375, 820, 1024, 1366]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/privacy');
    const footer = page.getByRole('contentinfo');
    const directions = footer.getByRole('link', { name: /^Get directions/ });
    // The globe's code comes as it nears the screen; then it's drawn, or its picture is where it can't be.
    await directions.evaluate((link) => link.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await expect(footer.locator('canvas').or(footer.getByRole('img', { name: /^GCCC Ibadan, / })).first()).toBeAttached({ timeout: 30_000 });
    for (const target of [directions, footer.getByRole('link', { name: 'Contact us' }), footer.getByRole('button', { name: 'Subscribe' })]) {
      await expect.poll(() => isOnTop(target), `${width}px: ${target}`).toBe(true);
    }
  }
});

test('a visitor writes from the contact page, and an admin finds it under Messages with a way to reply', async ({ page }, testInfo) => {
  // A visitor's journey and an admin's, with axe on each page: slower than one page.
  test.slow();
  const lastName = uniqueLetters(testInfo);

  await page.goto('/contact');
  await expect(page.getByRole('heading', { level: 1, name: 'Contact us' })).toBeVisible();
  const form = page.getByRole('region', { name: 'Send us a message' });
  // Nothing goes until it's filled in, and what's missing is said.
  await form.getByRole('button', { name: 'Send message' }).click();
  await expect(form.getByText('Enter your email address.')).toBeVisible();
  await expectAccessible(page);

  await form.getByLabel('First name').fill('Ada');
  await form.getByLabel('Last name').fill(lastName);
  await form.getByLabel('Email').fill('ada@example.com');
  await form.getByLabel('Subject').fill('Visiting on Sunday');
  await form.getByLabel('Message').fill('Is there parking?');
  await form.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByText('Thank you, Ada. Your message has reached the church.')).toBeFocused();

  const admin = page;
  await signedInAs(admin, 'admin');
  await admin.goto('/dashboard/form-responses?kind=contact');
  await admin.getByRole('searchbox', { name: 'Search forms' }).fill(lastName);
  await admin.getByRole('button', { name: 'Search', exact: true }).click();
  const row = admin.getByRole('row').filter({ hasText: lastName });
  await expect(row).toContainText('Visiting on Sunday');
  await expectAccessible(admin);

  await row.getByRole('link', { name: `Ada ${lastName}` }).click();
  await expect(admin.getByRole('heading', { level: 1, name: `Message from Ada ${lastName}` })).toBeVisible();
  await expect(admin.getByText('Is there parking?')).toBeVisible();
  await expect(admin.getByRole('link', { name: 'Reply by email to Ada' })).toHaveAttribute('href', /^mailto:ada@example\.com\?subject=Re%3A/);
  await expectAccessible(admin);
});
