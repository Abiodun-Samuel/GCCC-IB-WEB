import { expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config.js';
import { choose, expectAccessible, lagosDay, signedInAs, typeDay, uniqueLetters, uniquePhone } from './fixtures.js';

// Phase J: events (owner, 2026-12-11, items 9–14). An admin makes a featured
// event with a question; a visitor finds it on the homepage and registers;
// the admin sees who registered, and emails everyone (phase P).

test('an admin publishes a featured event, a visitor registers from the homepage, and the admin sees and emails them', async ({ page, browser, baseURL }, testInfo) => {
  test.slow();
  const title = `Carols ${uniqueLetters(testInfo)}`;
  const tomorrow = lagosDay(1);
  const phone = uniquePhone(testInfo);

  await signedInAs(page, 'admin');
  await page.goto('/dashboard/events/new');
  await page.getByLabel('Title').fill(title);
  await page.getByLabel(/^Where/).fill('The church hall');
  await typeDay(page, page, 'Starts on', tomorrow.typed);
  await typeDay(page, page, 'Ends on', tomorrow.typed);
  // The form's cards (phase Q item 6): "Featured" sits in "Who sees it", described as on the homepage until it's over.
  await page.getByRole('group', { name: 'Who sees it' }).getByText('Featured', { exact: true }).click();
  await expect(page.getByRole('switch', { name: 'Featured' })).toBeChecked();
  await expect(page.getByRole('switch', { name: 'Featured' })).toHaveAccessibleDescription('On the homepage until it’s over.');
  await page.getByRole('radiogroup', { name: 'Who may register' }).getByText('Anyone', { exact: true }).click();
  await page.getByRole('button', { name: 'Add a question' }).click();
  await page.getByRole('textbox', { name: 'Question 1' }).fill('Which service?');
  await choose(page, page, 'It takes', 'One of some choices');
  await page.getByLabel(/^Choices/).fill('First\nSecond');
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Create event' }).click();
  // A new event opens on its own page once saved (phase Q item 6).
  await expect(page).toHaveURL(/\/dashboard\/events\/[0-9a-z]+$/i);
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
  const eventPage = page.url();

  // A visitor: signed out, in a fresh context.
  const visitor = await browser.newContext({ baseURL });
  const home = await visitor.newPage();
  await home.goto('/');
  const events = home.getByRole('region', { name: 'Coming Up', exact: true });
  await events.scrollIntoViewIfNeeded();
  await events.getByRole('link', { name: new RegExp(title) }).first().click();
  await expect(home.getByRole('heading', { level: 1, name: title })).toBeVisible();
  await expectAccessible(home);
  const panel = home.getByRole('region', { name: 'Registration' });
  await panel.getByLabel('First name').fill('Ada');
  await panel.getByLabel('Last name').fill('Okafor');
  await panel.getByLabel('Phone').fill(phone.national);
  await panel.getByLabel(/^Email/).fill('ada.carols@example.com');
  await panel.getByRole('radiogroup', { name: 'Which service?' }).getByText('Second', { exact: true }).click();
  await panel.getByRole('button', { name: 'Register' }).click();
  await expect(panel.getByText(`Thank you, Ada. You’re registered for ${title}.`)).toBeVisible();
  await expect(panel.getByText(/We’re sending a confirmation to ada\.carols@example\.com\./)).toBeVisible();
  await visitor.close();

  await page.goto(`${new URL(eventPage).pathname}/registrations`);
  const table = page.getByRole('table', { name: 'Registrations' });
  await expect(table.getByText('Ada Okafor')).toBeVisible();
  await expect(table.getByText('Second')).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('link', { name: 'Email everyone' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Email everyone registered' })).toBeVisible();
  await page.getByRole('textbox', { name: 'Subject' }).fill('Doors open at 5');
  await page.getByRole('textbox', { name: 'Message' }).click();
  await page.keyboard.type('See you there.');
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  const check = page.getByRole('alertdialog', { name: 'Send to 1 email address?' });
  await check.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByRole('region', { name: 'Sent' }).getByText('Doors open at 5')).toBeVisible();
});

test('a picture chosen for a new event shows under the live site’s image rules', async ({ page, isMobile }) => {
  // The web app's img-src (.claude/rules/security.md), with this run's API in place of the live one:
  // no local (blob:) addresses, so a chosen picture is drawn on the page instead.
  const imageRules = `img-src 'self' https://res.cloudinary.com ${new URL(E2E_API_URL).origin} https://i.ytimg.com`;
  // Set in the page itself (a <meta>, as soon as it has a head): a page the test serves itself
  // counts as off this machine in Chromium, which then refuses its calls to the local API.
  await page.addInitScript((rules) => {
    const add = () => {
      const meta = document.createElement('meta');
      meta.httpEquiv = 'Content-Security-Policy';
      meta.content = rules;
      document.head.prepend(meta);
    };
    if (document.head) return add();
    const watcher = new MutationObserver(() => {
      if (!document.head) return;
      watcher.disconnect();
      add();
    });
    watcher.observe(document, { childList: true, subtree: true });
  }, imageRules);
  await signedInAs(page, 'admin');
  await page.goto('/dashboard/events/new');
  await expect(page.getByLabel('Title')).toBeVisible();
  const { picture, blobRefused } = await page.evaluate(async () => {
    // A 1600 × 900 picture, solid all over, so any part of it drawn shows.
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 900;
    const context = canvas.getContext('2d');
    context.fillStyle = '#1d4ed8';
    context.fillRect(0, 0, 1600, 900);
    // The rules are in force: the same picture from a local address is refused.
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    const refused = await new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(false);
      image.onerror = () => resolve(true);
      image.src = URL.createObjectURL(blob);
    });
    window.refused = [];
    document.addEventListener('securitypolicyviolation', (event) => window.refused.push(event.blockedURI));
    return { picture: canvas.toDataURL('image/png').split(',')[1], blobRefused: refused };
  });
  expect(blobRefused).toBe(true);

  await page.locator('input[type="file"]').setInputFiles({ name: 'hall.png', mimeType: 'image/png', buffer: Buffer.from(picture, 'base64') });

  const tile = page.getByRole('list', { name: 'The event’s pictures' }).locator('canvas');
  await expect(tile).toBeVisible();
  // Its middle is the picture's blue (an empty canvas is clear there).
  const middle = () => tile.evaluate((canvas) => [...canvas.getContext('2d').getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data]);
  await expect.poll(async () => { const [red, , blue, alpha] = await middle(); return alpha === 255 && blue > 180 && red < 60; }).toBe(true);
  // The preview beside the form shows it as the cover (on a phone it's behind a button).
  if (!isMobile) await expect(page.getByRole('region', { name: 'Preview' }).locator('canvas')).toBeVisible();
  expect(await page.evaluate(() => window.refused)).toEqual([]);
});

test('everyone signed in finds the events in their menu and on Home', async ({ page }) => {
  await signedInAs(page, 'worker');
  await page.goto('/dashboard');
  await expect(page.getByRole('region', { name: 'Upcoming events' })).toBeVisible();
  // Home fills in a part at a time: a link that moves as the mouse goes down isn't clicked.
  await expect(page.locator('main .animate-pulse')).toHaveCount(0);
  await page.getByRole('region', { name: 'Upcoming events' }).getByRole('link', { name: 'All events' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Events' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'New event' })).toHaveCount(0);
  await expectAccessible(page);
});
