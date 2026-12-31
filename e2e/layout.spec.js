import { expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config.js';
import { CHURCH, expectAccessible, signedInAs } from './fixtures.js';

const PHONE = { width: 320, height: 640 };

/**
 * No sideways scrolling at this width; on touch screens, every text control
 * at 16px or more (so iOS doesn't zoom in on focus). With a mouse, fields are
 * Nurvimo's compact 14px.
 */
async function expectFitsAndReadable(page, width) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  const smallControls = await page.evaluate(() => {
    if (!window.matchMedia('(pointer: coarse)').matches) return [];
    return [...document.querySelectorAll('input, select, textarea')]
      .filter((control) => control.offsetParent !== null && control.type !== 'radio' && control.type !== 'checkbox')
      .filter((control) => parseFloat(getComputedStyle(control).fontSize) < 16)
      .map((control) => control.outerHTML.slice(0, 80));
  });
  expect(smallControls).toEqual([]);
}

test('sign-in fits a 320px screen', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('/sign-in');
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  await expectFitsAndReadable(page, PHONE.width);
  await expectAccessible(page);
});

test('signed-in pages fit a 320px screen, and the menu opens as a drawer', async ({ page }) => {
  await signedInAs(page, 'admin');
  await page.setViewportSize(PHONE);

  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening), Ada$/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Can sign in' })).toBeVisible();
  await expectFitsAndReadable(page, PHONE.width);

  // Tables scroll sideways inside their own box (phase O item 6), so the page never does.
  await page.goto('/dashboard/members');
  await expect(page.getByRole('heading', { level: 1, name: 'Members' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Members' })).toBeVisible();
  await expectFitsAndReadable(page, PHONE.width);

  // A table row with a long, unbreakable email (seeded) scrolls in its table, not the page.
  await page.goto('/dashboard/join-requests');
  await expect(page.getByRole('main').getByText('oluwaseun.adebayo.followup@longmail-example.test')).toBeVisible();
  await expectFitsAndReadable(page, PHONE.width);
  await expectAccessible(page);

  // No bottom bar: the sidebar is hidden, and the menu control opens it as a drawer.
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  const drawer = page.getByRole('dialog', { name: 'Menu' });
  await expect(drawer.getByRole('link', { name: 'Join requests' })).toBeVisible();
  await expect(drawer.getByRole('link', { name: 'Units' })).toBeVisible();
  await expectAccessible(page);
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
});

test('at 1280px the main nav is a sidebar that collapses and comes back', async ({ page }) => {
  await signedInAs(page, 'admin');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/dashboard');

  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.getByRole('link', { name: 'Join requests' })).toBeVisible();
  const box = await nav.boundingBox();
  expect(box.x).toBeLessThan(40);
  await expectAccessible(page);

  const menu = page.getByRole('button', { name: 'Menu', exact: true });
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(nav.getByRole('link', { name: 'Join requests' })).toBeHidden();

  await menu.click();
  await expect(nav.getByRole('link', { name: 'Join requests' })).toBeVisible();
});

test('the menu is in groups, the footer is the logo and copyright, and the website is a link away (phase O)', async ({ page }) => {
  await signedInAs(page, 'admin');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/dashboard');

  const nav = page.getByRole('navigation', { name: 'Main' });
  for (const group of ['People', 'Services', 'Communication', 'Website', 'Insights', 'Settings']) {
    await expect(nav.getByRole('list', { name: group, exact: true })).toBeVisible();
  }
  const footer = page.getByRole('contentinfo');
  await expect(footer).toContainText(`© ${new Date().getFullYear()} ${CHURCH.name}. All rights reserved.`);
  await expect(footer.getByRole('link')).toHaveCount(0);

  await nav.getByRole('link', { name: 'Visit the website' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Where God Meets With His People' })).toBeVisible();
});

// A journey can end while an answer is still on its way (the app asks again as it opens pages); that isn't a failure.
test.afterEach(async ({ page }) => {
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

/**
 * Gives this page's church other details than the seeded ones. One church is
 * shared by every journey (phase A), so they're answered here, never saved.
 */
async function withChurch(page, church) {
  await page.route(`${E2E_API_URL}/me`, async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    await route.fulfill({ response, json: { ...body, data: { ...body.data, church: { ...body.data.church, ...church } } } });
  });
  await page.route(`${E2E_API_URL}/church/profile`, async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    await route.fulfill({ response, json: { data: { ...body.data, ...church } } });
  });
}

/** The wide logo the owner's church has (400×156), drawn here: the journeys never leave this machine. */
const WIDE_LOGO = 'https://res.cloudinary.com/e2e/image/upload/c_limit,w_512/f_auto/q_auto/v1/wide-logo.png';

async function withWideLogo(page) {
  await page.route('https://res.cloudinary.com/**', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="156"><rect width="400" height="156" fill="#0369a1"/></svg>',
    }));
  await withChurch(page, { logo_url: WIDE_LOGO });
}

const rightOf = async (locator) => {
  const { x, width } = await locator.boundingBox();
  return x + width;
};

test('with a wide logo, the app’s header and the homepage’s keep the logo clear of their controls at every width', async ({ page }) => {
  test.skip(test.info().project.name.startsWith('Mobile'), 'the desktop projects try every width');
  await withWideLogo(page);
  await signedInAs(page, 'admin');

  for (const width of [320, 375, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 });

    await page.goto('/dashboard');
    const banner = page.getByRole('banner');
    const brand = banner.getByRole('link', { name: new RegExp(`${CHURCH.name}$`) });
    const logo = brand.locator(`img[src="${WIDE_LOGO}"]`);
    await expect(logo).toBeVisible();
    await expect(banner.locator('[data-logo-skeleton]')).toHaveCount(0);
    const menu = banner.getByRole('button', { name: 'Menu', exact: true });
    expect(await rightOf(brand), `the brand ends before Menu at ${width}px`).toBeLessThanOrEqual((await menu.boundingBox()).x);
    expect(await rightOf(logo), `the logo stays inside the brand at ${width}px`).toBeLessThanOrEqual((await rightOf(brand)) + 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    await page.goto('/');
    const home = page.getByRole('navigation', { name: 'Main' });
    const homeLogo = home.locator(`img[src="${WIDE_LOGO}"]`).filter({ visible: true });
    await expect(homeLogo).toBeVisible();
    await expect(home.locator('[data-logo-skeleton]')).toHaveCount(0);
    const end = await rightOf(homeLogo);
    const controls = await home.getByRole('button').filter({ visible: true }).all();
    for (const control of controls) expect(end, `the homepage’s logo ends before its buttons at ${width}px`).toBeLessThanOrEqual((await control.boundingBox()).x);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

// Owner, 2026-12-30: "flickering when church logo changes from the default logo to the church logo".
test('the church’s logo never follows the default one, and nothing moves as it arrives', async ({ page }) => {
  test.slow();
  await withWideLogo(page);
  // Counts every moment the default logo is on the page, however short.
  await page.addInitScript(() => {
    window.defaultLogoSeen = 0;
    new MutationObserver(() => {
      if (document.querySelector('img[src^="/images/logo/"]')) window.defaultLogoSeen += 1;
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] });
  });

  for (const path of ['/', '/about', '/sign-in']) {
    // The details wait until the test lets them go, then the logo's picture does.
    const held = {};
    const detailsHeld = new Promise((resolve) => { held.details = resolve; });
    const pictureHeld = new Promise((resolve) => { held.picture = resolve; });
    const holdDetails = async (route) => { await detailsHeld; await route.fallback(); };
    const holdPicture = async (route) => { await pictureHeld; await route.fallback(); };
    await page.route(`${E2E_API_URL}/church/profile`, holdDetails);
    await page.route('https://res.cloudinary.com/**', holdPicture);

    await page.goto(path);
    const heading = page.getByRole('heading', { level: 1 });
    const block = page.locator('[data-logo-skeleton]').filter({ visible: true }).first();
    const logo = page.locator(`img[src="${WIDE_LOGO}"]`);
    await expect(heading).toBeVisible();
    await expect(block).toBeVisible();
    const at = async (locator) => { const { y, height } = await locator.boundingBox(); return { y: Math.round(y), height: Math.round(height) }; };
    // The homepage's heading rises as the page opens: measured once it's there.
    await expect(async () => {
      const first = await at(heading);
      await page.waitForTimeout(300);
      expect(await at(heading)).toEqual(first);
    }).toPass();
    const before = { logo: await at(block), heading: await at(heading) };

    held.details();
    await expect(logo.first()).toBeAttached();
    expect({ logo: await at(block), heading: await at(heading) }, `${path}: the details are in`).toEqual(before);

    held.picture();
    await expect(page.locator('[data-logo-skeleton]')).toHaveCount(0);
    expect({ logo: await at(logo.filter({ visible: true }).first()), heading: await at(heading) }, `${path}: the logo is in`).toEqual(before);
    expect(await page.evaluate(() => window.defaultLogoSeen), `${path}: the default logo`).toBe(0);

    await page.unroute(`${E2E_API_URL}/church/profile`, holdDetails);
    await page.unroute('https://res.cloudinary.com/**', holdPicture);
  }
});

/**
 * Boxes that hide what sticks out of them, and whose insides a script (or the browser, taking someone to a link in
 * them) can still slide out of place.
 */
const slidingBoxes = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('body *')]
      .filter((box) => box.clientHeight > 40 && box.querySelector('a[href], button, input, textarea') && /hidden/.test(getComputedStyle(box).overflow))
      .filter((box) => {
        const [top, left] = [box.scrollTop, box.scrollLeft];
        box.scrollTo({ top: top + 30, left: left + 30, behavior: 'instant' });
        const slid = box.scrollTop !== top || box.scrollLeft !== left;
        box.scrollTo({ top, left, behavior: 'instant' });
        return slid;
      })
      .map((box) => `${box.localName}${box.id && `#${box.id}`} ${box.className}`.slice(0, 120)),
  );

// overflow-hidden is still a box the browser scrolls: Tab to a link in the hero moved the hero's insides, which then crept
// back under the visitor and stopped "Join Our Community" on its way. overflow-clip hides the same and can't be scrolled.
test('nothing inside a page’s sections slides out of place when a link in them is gone to', async ({ page }) => {
  test.slow();
  for (const path of ['/', '/about', '/contact', '/forms?tab=testimony', '/sermons', '/gallery', '/privacy']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('contentinfo').getByRole('list', { name: 'Reach us' })).toBeAttached();
    if (path === '/') await expect(page.getByRole('region', { name: 'Latest Sermons' })).toBeAttached();
    expect(await slidingBoxes(page), path).toEqual([]);
  }
});

test('a long church name and a long email fit a 320px screen', async ({ page }) => {
  const church = { name: 'Glory Realms Christian Centre, Ogbomoso Oke-Ado District Hub', short_name: 'GRCCOOAD Hu' };
  await signedInAs(page, 'long_admin');
  await withChurch(page, church);
  await page.setViewportSize(PHONE);

  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening), Oluwatobiloba$/ })).toBeVisible();
  // The header's brand (ADR 0044): the logo, then the name in full, its short form or
  // neither, as there's room, and never under the Menu button. It's read out in full at every width.
  const banner = page.getByRole('banner');
  const brand = banner.getByRole('link', { name: new RegExp(`${church.name}$`) });
  for (const width of [320, 375, 430]) {
    await page.setViewportSize({ width, height: PHONE.height });
    await expect(brand.getByRole('img')).toBeVisible();
    const menu = await banner.getByRole('button', { name: 'Menu', exact: true }).boundingBox();
    expect(await rightOf(brand), `the brand ends before Menu at ${width}px`).toBeLessThanOrEqual(menu.x);
    for (const words of await brand.getByTitle(church.name).filter({ visible: true }).all()) {
      expect(await rightOf(words), `the name ends before Menu at ${width}px`).toBeLessThanOrEqual(menu.x);
    }
    await expectFitsAndReadable(page, width);
  }
  await page.setViewportSize(PHONE);

  await page.goto('/dashboard/profile');
  // The email is shown, locked, in its field (2D item 1).
  // Exact: "Email notifications" (phase E) is a section on the same page.
  await expect(page.getByRole('main').getByLabel('Email', { exact: true })).toHaveValue('oluwatobiloba.adeyemi.longadmin@longmail-example.test');
  await expectFitsAndReadable(page, PHONE.width);
  await expectAccessible(page);
});
