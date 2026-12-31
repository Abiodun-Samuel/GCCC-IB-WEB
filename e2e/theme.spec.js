import { expect, test } from '@playwright/test';
import { expectAccessible, openThemeMenu, setTheme, signedInAs } from './fixtures.js';

test('choosing Dark switches every page to the charcoal theme, which passes axe and survives a reload', async ({ page }) => {
  await signedInAs(page, 'admin');
  await page.goto('/dashboard');
  await expect(page.getByRole('link', { name: 'Can sign in' })).toBeVisible();

  await openThemeMenu(page);
  await page.getByRole('menuitemradio', { name: 'Dark' }).click();
  await expect(page.locator('html')).toContainClass('dark');
  await expectAccessible(page);

  await page.reload();
  await expect(page.locator('html')).toContainClass('dark');
  await expect(page.getByRole('link', { name: 'Can sign in' })).toBeVisible();

  await page.goto('/dashboard/members');
  await expect(page.getByRole('heading', { level: 1, name: 'Members' })).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('button', { name: 'Invite to sign in' }).click();
  await expect(page.getByRole('dialog', { name: 'Invite someone to sign in' })).toBeVisible();
  await expectAccessible(page);
});

test('System follows the device', async ({ page }) => {
  await setTheme(page, 'system');
  await signedInAs(page, 'admin');

  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/dashboard');
  await expect(page.getByRole('link', { name: 'Can sign in' })).toBeVisible();
  await expect(page.locator('html')).not.toContainClass('dark');

  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toContainClass('dark');
});

test('the sign-in page follows a saved dark choice too', async ({ page }) => {
  await setTheme(page, 'dark');
  await page.goto('/sign-in');

  await expect(page.locator('html')).toContainClass('dark');
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  await expectAccessible(page);
});

test('the dark class is on <html> before the app runs, so a saved dark theme never flashes light', async ({ page }) => {
  await setTheme(page, 'dark');
  // When parsing ends ("interactive"), only the blocking theme-init.js in <head>
  // has run; the app's module script runs after this.
  await page.addInitScript(() => {
    document.addEventListener('readystatechange', () => {
      if (document.readyState === 'interactive') {
        window.darkBeforeApp = document.documentElement.classList.contains('dark');
      }
    });
  });

  await page.goto('/sign-in');
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  expect(await page.evaluate(() => window.darkBeforeApp)).toBe(true);
});
