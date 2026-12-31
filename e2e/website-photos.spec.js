import { copyFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { choose, expectAccessible, signedInAs, uniqueLetters } from './fixtures.js';

// The website's photos (ADR 0063): 14 in the gallery, 4 for About and 6 for the
// hero (E2eSeeder), their files the in-memory store's (LOGO_STORE=fake). An
// admin's journey in another browser may add some meanwhile, even at the start, so photos are followed by name, not number.

const PICTURE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'fixtures/logo.png');
const isPhone = () => test.info().project.name.startsWith('Mobile');

/** Copies of a picture to upload, each named as a person would name it. */
const picturesNamed = (names) =>
  names.map((name) => {
    const file = test.info().outputPath(name);
    copyFileSync(PICTURE, file);
    return file;
  });

/** A section's cards on the dashboard, and doing something from one's menu. */
function cardsIn(page, label) {
  const grid = page.getByRole('grid', { name: label });
  const card = (name) => grid.getByRole('row', { name, exact: true });
  const menu = async (name, action) => {
    await card(name).getByRole('button', { name: `Actions for ${name}` }).click();
    await page.getByRole('menuitem', { name: action, exact: true }).click();
  };
  return { grid, card, menu };
}

/** Ticks photos and deletes them together, once that's confirmed. */
async function deleteAll(page, card, names) {
  for (const name of names) {
    // The box as it's drawn (the real one is hidden inside it), once nothing covers it: on a phone, a message can for a while.
    await card(name).locator('label').click();
    await expect(card(name).getByRole('checkbox')).toBeChecked();
  }
  const bar = page.getByRole('region', { name: 'Selected photos' });
  await expect(bar.getByText(`${names.length} photos selected`)).toBeVisible();
  await bar.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('alertdialog', { name: `Delete ${names.length} photos?` }).getByRole('button', { name: 'Delete' }).click();
  for (const name of names) await expect(card(name)).toHaveCount(0);
}

test('a visitor opens a photo on the homepage, then the whole gallery, an album and a shared photo', async ({ page }) => {
  test.slow();
  await page.goto('/');
  const gallery = page.getByRole('region', { name: 'Every Face, Every Story' });
  await gallery.scrollIntoViewIfNeeded();
  const wall = gallery.getByRole('list', { name: 'Photos from the gallery' });
  await expect(wall.getByRole('button', { name: 'Gallery photo 1', exact: true })).toBeVisible();

  // The photo is in the address, so Back closes it, right where they were.
  await wall.getByRole('button', { name: 'Gallery photo 2', exact: true }).click();
  const viewer = page.getByRole('dialog', { name: 'Photos' });
  const showing = (name) => expect(viewer.getByText(new RegExp(`^Photo \\d+ of \\d+: ${name}$`))).toBeAttached();
  await showing('Gallery photo 2');
  await expect(viewer.getByRole('img', { name: 'Gallery photo 2', exact: true })).toBeInViewport();
  await expect(viewer.getByText(/^\d\d \/ \d\d$/)).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await showing('Gallery photo 3');
  await expect(page).toHaveURL(/\?photo=/);
  await expectAccessible(page);
  await page.goBack();
  await expect(viewer).toBeHidden();
  await expect(page).toHaveURL(/\/$/);
  await expect(wall).toBeInViewport();

  await gallery.getByRole('link', { name: /^See all \d\d photos$/ }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/gallery$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Gallery' })).toBeVisible();
  const photos = page.getByRole('list', { name: 'Photos', exact: true }).getByRole('listitem');
  await expect(page.getByRole('button', { name: 'Gallery photo 14', exact: true })).toBeAttached();
  await expect(page.getByRole('button', { name: 'A photo kept back' })).toHaveCount(0);
  await expectAccessible(page);

  await page.getByRole('link', { name: /^Hangout 2026.*3 photos$/ }).click();
  await expect(photos).toHaveCount(3);
  await page.getByRole('button', { name: 'Gallery photo 3', exact: true }).click();
  await expect(viewer.getByText('03 / 03')).toBeVisible();

  // A link to one photo opens it for whoever has it.
  const shared = page.url();
  await page.goto('/privacy');
  await page.goto(shared);
  await expect(viewer.getByRole('img', { name: 'Gallery photo 3', exact: true })).toBeVisible();
  await viewer.getByRole('button', { name: 'Close' }).click();
  await expect(viewer).toBeHidden();
  await expect(photos).toHaveCount(3);
});

test('on a phone a swipe moves between photos', async ({ page }) => {
  test.skip(test.info().project.name !== 'Mobile Chrome', 'touches can only be made by hand in Chrome');
  await page.goto('/gallery');
  await page.getByRole('button', { name: 'Gallery photo 1', exact: true }).click();
  const viewer = page.getByRole('dialog', { name: 'Photos' });
  const box = await viewer.getByRole('img', { name: 'Gallery photo 1', exact: true }).boundingBox();
  const y = box.y + box.height / 2;
  const touch = await page.context().newCDPSession(page);
  const send = (type, x) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: x === null ? [] : [{ x, y }] });
  await send('touchStart', 300);
  for (let x = 280; x >= 80; x -= 20) await send('touchMove', x);
  await send('touchEnd', null);

  await expect(viewer.getByText(/^Photo \d+ of \d+: Gallery photo 2$/)).toBeAttached();
  await expect(viewer.getByRole('img', { name: 'Gallery photo 2', exact: true })).toBeInViewport();
});

test('nothing on the homepage moves when its photos arrive', async ({ page }) => {
  let answer;
  const asked = new Promise((resolve) => {
    answer = resolve;
  });
  await page.route('**/api/v1/public/website-photos', async (route) => {
    await asked;
    await route.continue();
  });
  await page.goto('/');
  const gallery = page.getByRole('region', { name: 'Every Face, Every Story' });
  await expect(gallery).toBeAttached();
  await expect(page.getByRole('region', { name: 'Where God Meets With His People' }).getByRole('listitem').first()).toBeVisible();
  await page.waitForLoadState('networkidle').catch(() => {});

  /** Where each section and each link of the header and footer is, and its size, to the pixel. */
  const places = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('main section, header a, footer, footer a')].map((part) => {
        const box = part.getBoundingClientRect();
        return [part.localName, part.textContent.trim().slice(0, 20), ...[box.left, box.top + window.scrollY, box.width, box.height].map(Math.round)].join(' ');
      }),
    );
  const before = await places();
  expect(before.length).toBeGreaterThan(10);
  answer();
  await expect(gallery.getByRole('list', { name: 'Photos from the gallery' })).toBeAttached();

  expect(await places()).toEqual(before);
});

test('an admin adds photos, describes, hides and deletes them', async ({ page }) => {
  test.slow();
  // Words of this run's own, as the journeys run side by side.
  const mine = uniqueLetters(test.info());
  const [first, second] = [`Choir ${mine}`, `Ushers ${mine}`];
  await signedInAs(page, 'admin');
  await page.goto('/dashboard/website-photos');
  const { card, menu } = cardsIn(page, 'Gallery photos');
  await expect(card('Gallery photo 1')).toBeVisible();
  await expect(card('A photo kept back').getByText('Hidden')).toBeVisible();
  await expectAccessible(page);

  // 1. Two photos and a file that isn't one: the first two go up, in their names' order, and the third says why not.
  await page.locator('input[type="file"]').setInputFiles(picturesNamed([`02 ${second}.png`, `01 ${first}.png`, `03 ${mine}.gif`]));
  await expect(page.getByText('2 photos added')).toBeVisible();
  const notAdded = page.getByRole('alert');
  await expect(notAdded).toContainText(`03 ${mine}.gif: Not a JPEG, PNG or WebP photo.`);
  await notAdded.getByRole('button', { name: 'Dismiss' }).click();
  await expect(card(first)).toBeVisible();

  // 2. Its words, the part that stays in view, and its album.
  await card(second).getByText(second).click();
  const dialog = page.getByRole('dialog', { name: 'Edit photo' });
  await expect(dialog.getByText(/^Added by /)).toBeVisible();
  await dialog.getByRole('textbox', { name: 'What it shows' }).fill(`${second} at the door`);
  await dialog.getByRole('slider', { name: 'Part that stays in view, across' }).press('ArrowRight');
  await choose(dialog, page, 'Album', 'Sundays');
  await expectAccessible(page);
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
  await expect(card(`${second} at the door`).getByText('Sundays')).toBeVisible();

  // 3. Hidden, it's off the website at once.
  await menu(`${second} at the door`, 'Hide');
  await expect(card(`${second} at the door`).getByText('Hidden')).toBeVisible();
  const visitor = await page.context().newPage();
  await visitor.goto('/gallery');
  await expect(visitor.getByRole('button', { name: first, exact: true })).toBeVisible();
  await expect(visitor.getByRole('button', { name: `${second} at the door` })).toHaveCount(0);
  await visitor.close();

  // 4. Both ticked, then deleted together once that's confirmed.
  await deleteAll(page, card, [first, `${second} at the door`]);
});

test('photos are put in order from their menu, with the keyboard, and by dragging', async ({ page }) => {
  test.slow();
  // The later of two saves of one section's order wins, so browsers running side by side have one each.
  const [section, label] = ['webkit', 'Mobile Chrome'].includes(test.info().project.name) ? ['about', 'About photos'] : ['hero', 'Hero photos'];
  const mine = uniqueLetters(test.info());
  const [first, second, third] = ['One', 'Two', 'Three'].map((name) => `${name} ${mine}`);
  await signedInAs(page, 'admin');
  await page.goto(`/dashboard/website-photos?section=${section}`);
  const { grid, card, menu } = cardsIn(page, label);
  await expect(card(section === 'hero' ? 'Hero photo 1' : 'About photo 1')).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles(picturesNamed([`01 ${first}.png`, `02 ${second}.png`, `03 ${third}.png`]));
  await expect(page.getByText('3 photos added')).toBeVisible();

  const order = () =>
    grid.getByRole('row').evaluateAll((rows, words) => rows.map((row) => row.getAttribute('aria-label')).filter((name) => name?.endsWith(words)), mine);
  /** Moves them in some way, and waits for the server to have it. */
  const moved = async (move, expected) => {
    const saved = page.waitForResponse((response) => response.url().endsWith('/website-photos/order') && response.status() === 204);
    await move();
    await saved;
    await expect.poll(order).toEqual(expected);
  };

  await moved(() => menu(second, 'Move earlier'), [second, first, third]);
  if (!isPhone()) {
    // Enter on a photo's handle, the arrows to a place, Enter again.
    await moved(async () => {
      await card(second).getByRole('button', { name: /^Drag/ }).focus();
      await page.keyboard.press('Enter');
      await expect(grid.locator('[data-drop-target]')).toBeAttached();
      await page.keyboard.press('End');
      await page.keyboard.press('Enter');
    }, [first, third, second]);

    // As a hand does it: pressed, moved off, and along to the first card's left edge.
    await moved(async () => {
      await card(second).scrollIntoViewIfNeeded();
      const [from, to] = [await card(second).boundingBox(), await card(first).boundingBox()];
      await page.mouse.move(from.x + from.width / 2, from.y + 60);
      await page.mouse.down();
      await page.mouse.move(to.x + 20, to.y + 60, { steps: 12 });
      // The line that shows where it'd go (it's drawn beside an element with no width of its own).
      await expect(grid.locator('[data-drop-target]')).toBeAttached();
      await page.mouse.up();
    }, [second, first, third]);
  }

  await page.reload();
  await expect(card(first)).toBeVisible();
  expect(await order()).toEqual([second, first, third]);
  await deleteAll(page, card, [first, second, third]);
});
