import { expect, test } from '@playwright/test';
import { expectAccessible, signedInAs } from './fixtures.js';

// Phase H: the old homepage restored at /, with the GCCC Hangout 2026 page's
// hero, for visitors and the signed in alike. Read-only, so every project runs it.

const visible = (locator) => locator.filter({ visible: true }).first();

test('a visitor reads the homepage, opens a photo and finds the forms', async ({ page }) => {
  // The whole page, footer included, then axe twice: slower than one screen.
  test.slow();
  await page.goto('/');

  await expect(
    page.getByRole('heading', { level: 1, name: 'Where God Meets With His People' }),
  ).toBeVisible();
  await expect(visible(page.getByRole('link', { name: /Sign In/ }))).toHaveAttribute('href', '/sign-in');
  await expectAccessible(page);

  await page.getByRole('link', { name: 'Who We Are' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'A Family on Mission' })).toBeInViewport();

  // One gallery (ADR 0063); its photos and its viewer have their own journeys (website-photos.spec.js).
  const gallery = page.getByRole('region', { name: 'Every Face, Every Story' });
  await gallery.scrollIntoViewIfNeeded();
  await gallery.getByRole('list', { name: 'Photos from the gallery' }).getByRole('button').first().click();
  await expect(page.getByRole('dialog', { name: 'Photos' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  const prayer = page.getByRole('region', { name: 'Ask, pray and share' }).getByRole('link').nth(1);
  await expect(prayer).toHaveAttribute('href', '/forms?tab=prayer');
  await expect(prayer).not.toHaveAttribute('target');

  // The footer's words fade in as it comes into view: checked once they have.
  const visit = page.getByRole('heading', { level: 2, name: 'Find Your Way Home' });
  await visit.scrollIntoViewIfNeeded();
  await expect.poll(() => visit.evaluate((heading) => Number(getComputedStyle(heading.parentElement.parentElement).opacity))).toBeGreaterThan(0.99);
  await expectAccessible(page);
});

test('Sermons is in the header and the footer without waiting for the sermons (phase O item 11)', async ({ page }) => {
  // The sermons never answer: the links mustn't wait for them.
  await page.route('**/api/v1/public/sermons**', () => {});
  await page.goto('/');

  // On phones the header's links sit in its menu, so the link is checked where it is, shown or not.
  await expect(page.locator('nav[aria-label="Main"] a[href="/sermons"]').first()).toBeAttached();
  const footerLink = page.getByRole('contentinfo').getByRole('link', { name: 'Sermons' });
  await footerLink.scrollIntoViewIfNeeded();
  await expect(footerLink).toHaveAttribute('href', '/sermons');
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await footerLink.click();
  await expect(page).toHaveURL(/\/sermons$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Sermons' })).toBeVisible();
});

test('the signed in open their Home from the account menu', async ({ page }) => {
  await signedInAs(page, 'worker');
  await page.goto('/');

  await visible(page.getByRole('button', { name: /^Account menu:/ })).click();
  await page.getByRole('menuitem', { name: 'Dashboard' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

/** The hero's first line: the seeded church's street, as long as the owner's own (ChurchSeeder). */
const STREET = /^13 Ayo Oluwole Street/;
const heroFacts = (page) => page.getByRole('region', { name: 'Where God Meets With His People' }).getByRole('list').first();

test('on a 1366×768 laptop the headline and both ways in are wholly on the first screen', async ({
  page,
}) => {
  test.skip(test.info().project.name.startsWith('Mobile'), 'a laptop screen');
  // A 1366×768 laptop's browser leaves about 657px for the page.
  await page.setViewportSize({ width: 1366, height: 657 });
  await page.goto('/');
  await expect(heroFacts(page).getByText(STREET)).toBeVisible();

  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('link', { name: 'Join Our Community' })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('link', { name: 'Who We Are' })).toBeInViewport({ ratio: 1 });
});

for (const width of [320, 375, 640, 1024, 1440]) {
  test(`at ${width}px a long address stays inside the hero’s card and the phone number is whole`, async ({ page }) => {
    test.skip(test.info().project.name.startsWith('Mobile'), 'the desktop projects try every width');
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const facts = heroFacts(page);
    await expect(facts.getByText(STREET)).toBeVisible();

    const cut = await facts.evaluate((card) => {
      const edge = card.getBoundingClientRect();
      return [...card.querySelectorAll('p')].flatMap((line) => {
        const box = line.getBoundingClientRect();
        const words = document.createRange();
        words.selectNodeContents(line);
        const problems = [];
        if (box.left < edge.left || box.right > edge.right) problems.push(`past the card: ${line.textContent}`);
        // The street alone may be cut short (the footer has it in full).
        if (!line.textContent.startsWith('13 Ayo') && words.getBoundingClientRect().right > box.right + 0.5) problems.push(`cut short: ${line.textContent}`);
        return problems;
      });
    });
    expect(cut).toEqual([]);
  });
}

/** A featured event, as the API answers one, so the header has its Events link whatever other journeys made. */
const FEATURED = {
  id: '01jevent000000000000000001',
  slug: 'carol-night-ab12cd',
  title: 'Carol Night',
  starts_at: '2099-12-20T17:00:00Z',
  ends_at: '2099-12-20T20:00:00Z',
  time_zone: 'Africa/Lagos',
  timing: 'upcoming',
  venue: 'The church hall',
  has_service: false,
  excerpt: 'Songs and the Christmas story.',
  cover: null,
  featured: true,
  published: true,
  registration: { mode: 'off', state: 'off', opens_at: null, closes_at: null },
  registered: false,
};

for (const width of [1024, 1152]) {
  test(`at ${width}px the header's links never run into its buttons, signed out or in`, async ({ page }) => {
    test.skip(test.info().project.name.startsWith('Mobile'), 'the desktop header');
    await page.setViewportSize({ width, height: 800 });
    await page.route('**/api/v1/public/events?**', async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, json: { data: [FEATURED] } });
    });
    for (const signedIn of [false, true]) {
      if (signedIn) await signedInAs(page, 'worker');
      await page.goto('/');
      // All seven links: Events and Gallery come only with something to show, and the menu is at its widest with both.
      for (const name of ['Events', 'Gallery']) {
        await expect(visible(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }))).toBeVisible();
      }
      const forms = visible(page.getByRole('link', { name: 'Forms' }));
      const theme = visible(page.getByRole('button', { name: 'Theme' }));
      const formsBox = await forms.boundingBox();
      const themeBox = await theme.boundingBox();
      expect(
        formsBox.x + formsBox.width,
        `Forms ends before the theme button (${signedIn ? 'signed in' : 'signed out'})`,
      ).toBeLessThanOrEqual(themeBox.x);
    }
  });
}

for (const width of [320, 1024]) {
  test(`nothing scrolls sideways at ${width}px`, async ({ page }) => {
    test.skip(test.info().project.name.startsWith('Mobile'), 'the desktop projects try both widths');
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test('under reduced motion the hero stands still and everything is there at once', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/');

  const heading = page.getByRole('heading', { level: 1, name: 'Where God Meets With His People' });
  await expect(heading).toBeVisible();
  await expect.poll(() => heading.evaluate((element) => getComputedStyle(element.querySelector('span')).opacity)).toBe('1');
  const track = page.locator('[data-hero-track]').first();
  expect(await track.evaluate((element) => getComputedStyle(element).animationName)).toBe('none');
  // Nothing moves, so there's nothing to pause.
  await expect(page.getByRole('button', { name: 'Pause the moving photos' })).toBeHidden();
  await context.close();
});
