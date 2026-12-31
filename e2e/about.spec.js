import { expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config.js';
import { expectAccessible } from './fixtures.js';

// The church's About page (owner, 2026-12-30, ADR 0068), reached from the
// homepage's own part of it. Read-only, so every project runs it.
// Then what every inner page shares: one width, and one footer.

test('a visitor reads about the church from the homepage, then finds the way there', async ({ page }) => {
  test.slow();
  await page.goto('/');
  const about = page.getByRole('region', { name: 'A Family on Mission' });
  const more = about.getByRole('link', { name: 'More about us' });
  await more.scrollIntoViewIfNeeded();
  await more.click();

  await expect(page).toHaveURL(/\/about$/);
  const heading = page.getByRole('heading', { level: 1, name: 'About us' });
  await expect(heading).toBeInViewport();
  await expect(page.getByRole('region', { name: 'What we live by' })).toBeVisible();
  await expect(page.locator('[data-time-skeleton]')).toHaveCount(0);
  await expectAccessible(page);

  await page.getByRole('link', { name: 'Find your way here' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Find Your Way Home' })).toBeInViewport();
});

test('the header’s About opens it from any page', async ({ page }) => {
  await page.goto('/privacy');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  // On phones the header's links are in its menu.
  const menu = page.getByRole('button', { name: 'Open menu' });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'About', exact: true }).filter({ visible: true }).click();

  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole('heading', { level: 1, name: 'About us' })).toBeInViewport();
});

test('every inner page is as wide as the next, with the footer in line under it, and the same footer', async ({ page }) => {
  test.slow();
  // No events, so no link to them: the journeys beside this one add and delete theirs as it goes from page to page.
  await page.route(`${E2E_API_URL}/public/events`, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: { data: [] } });
  });
  for (const width of [375, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const seen = {};
    for (const path of ['/about', '/sermons', '/gallery', '/contact', '/forms', '/privacy']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const footer = page.getByRole('contentinfo');
      const pages = footer.getByRole('list', { name: 'Pages' });
      await expect(footer.getByRole('list', { name: 'Reach us' })).toBeVisible();
      seen[path] = {
        title: await page.getByRole('heading', { level: 1 }).evaluate((title) => Math.round(title.getBoundingClientRect().left)),
        footer: await footer.locator('#newsletter').evaluate((part) => Math.round(part.getBoundingClientRect().left)),
        links: await pages.getByRole('link').allInnerTexts(),
      };
    }
    const about = seen['/about'];
    expect(about.footer, `the footer at ${width}px`).toBe(about.title);
    for (const [path, found] of Object.entries(seen)) expect(found, `${path} at ${width}px`).toEqual(about);
  }
});
