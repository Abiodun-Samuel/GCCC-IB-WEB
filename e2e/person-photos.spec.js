import { expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config.js';
import { addPerson, expectAccessible, seeded, signedInAs, uniqueLetters, uniquePhone } from './fixtures.js';

// The church's photo of a person (phase R, ADR 0054): admins and the Follow-up
// unit choose one on the person's page, frame the face, save it once the person
// agreed, see it in the lists and large, and remove it.

/** An 800 × 1000 PNG drawn in the page: a light face on a blue ground. */
async function aPortrait(page) {
  const dataUrl = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 1000;
    const context = canvas.getContext('2d');
    context.fillStyle = '#1d4ed8';
    context.fillRect(0, 0, 800, 1000);
    context.fillStyle = '#f2c9a0';
    context.beginPath();
    context.arc(400, 400, 220, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#1f2937';
    for (const x of [320, 480]) {
      context.beginPath();
      context.arc(x, 360, 24, 0, Math.PI * 2);
      context.fill();
    }
    return canvas.toDataURL('image/png');
  });
  return {
    name: 'portrait.png',
    mimeType: 'image/png',
    buffer: Buffer.from(dataUrl.split(',')[1], 'base64'),
  };
}

/** Chooses the photo through the button's file picker. */
async function choosePhoto(page, button, file) {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), button.click()]);
  await chooser.setFiles(file);
}

test('an admin adds a first timer’s photo, frames the face, sees it large and removes it', async ({
  page,
  request,
  isMobile,
}, testInfo) => {
  // A dozen steps with two dialogs and two uploads: WebKit needs more than the default minute.
  test.slow();
  const firstName = uniqueLetters(testInfo);
  const name = `${firstName} Photo`;
  const phone = uniquePhone(testInfo);
  const person = await addPerson(request, 'admin', {
    first_name: firstName,
    last_name: 'Photo',
    phone: phone.e164,
  });

  await signedInAs(page, 'admin');
  await page.goto(`/dashboard/first-timers/${person.id}`);
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  // The photo sits in the navy banner, the region named by their name (design A).
  const summary = page.getByRole('region', { name, exact: true });
  await expect(summary.locator('[data-initials]')).toHaveCount(1);
  const file = await aPortrait(page);

  // 1. Choosing a photo opens the framing, with Save off until they agree.
  await choosePhoto(page, summary.getByRole('button', { name: 'Add photo' }), file);
  const framing = page.getByRole('dialog', { name: 'Frame the face' });
  await expect(framing).toBeVisible();
  const save = framing.getByRole('button', { name: 'Save' });
  await expect(save).toBeDisabled();
  await expect(framing.getByText('1.5×')).toBeVisible();
  await expectAccessible(page);
  if (!isMobile) {
    // On a laptop's short screen the photo sits beside the zoom, the tick and Save: nothing to scroll to.
    const screen = page.viewportSize();
    const photo = await framing.getByRole('button', { name: 'Face frame' }).locator('..').boundingBox();
    const saveBox = await save.boundingBox();
    expect(photo.x + photo.width).toBeLessThan(saveBox.x);
    expect(saveBox.y).toBeLessThan(photo.y + photo.height);
    expect(saveBox.y + saveBox.height).toBeLessThanOrEqual(screen.height);
    const scrolls = await framing.evaluate((dialog) =>
      [...dialog.querySelectorAll('*')].some(
        (element) => getComputedStyle(element).overflowY === 'auto' && element.scrollHeight > element.clientHeight,
      ),
    );
    expect(scrolls).toBe(false);
  }

  // 2. The frame moves with the arrow keys and zooms with +.
  const frame = framing.getByRole('button', { name: 'Face frame' });
  const before = Number(await frame.getAttribute('data-x'));
  await frame.focus();
  await page.keyboard.press('ArrowRight');
  await expect(frame).toHaveAttribute('data-x', String(before + 16));
  await page.keyboard.press('+');
  await expect(framing.getByText('1.75×')).toBeVisible();
  await expect(frame).toHaveAttribute('data-side', '457');

  await framing.getByText('They agreed to this photo', { exact: true }).click();
  await expect(save).toBeEnabled();
  await save.click();
  await expect(page.getByText('Photo saved')).toBeVisible();
  await expect(framing).toHaveCount(0);

  // 3. The face shows on their page, in the timeline and in the First timers list.
  const view = summary.getByRole('button', { name: `View ${name}’s photo` });
  await expect(view.locator('img')).toHaveAttribute('src', /\/api\/v1\/person-photos\//);
  await expect(summary.getByRole('button', { name: 'Change photo' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Timeline' })).toContainText(
    'Ada Admin added a photo. They agreed to it.',
  );
  await expectAccessible(page);

  await page.goto('/dashboard/first-timers');
  await page.getByLabel('Search first timers').fill(phone.national);
  await page.getByLabel('Search first timers').press('Enter');
  const table = page.getByRole('table', { name: 'First timers' });
  await expect(table.getByRole('row')).toHaveCount(2);
  await expect(table.locator('img')).toHaveAttribute('src', /\/api\/v1\/person-photos\//);

  // 4. Large: the whole photo, big enough to see the face properly.
  await table.getByRole('link', { name }).click();
  await view.click();
  const viewer = page.getByRole('dialog', { name });
  const photo = viewer.getByRole('img', { name });
  await expect.poll(() => photo.evaluate((image) => image.complete && image.naturalWidth)).toBe(800);
  await expect(viewer.locator('[data-skeleton-photo]')).toHaveCount(0);
  await expect(viewer).toContainText(/Taken by Ada Admin on \d{1,2} [A-Z][a-z]{2} \d{4}/);
  const box = await photo.boundingBox();
  const screen = page.viewportSize();
  // As big as the screen allows: on a phone the whole width, or 60% of the height when the
  // height runs out first; on a computer at least 500px tall.
  const fills = testInfo.project.use.isMobile
    ? box.width >= screen.width - 1 || box.height >= screen.height * 0.6
    : box.height >= 500;
  expect(
    fills,
    `${Math.round(box.width)}×${Math.round(box.height)} in ${screen.width}×${screen.height}`,
  ).toBe(true);
  // Nothing of the photo is cut off: its box keeps the photo's own shape.
  expect(Math.abs(box.width / box.height - 0.8)).toBeLessThan(0.01);
  await expectAccessible(page);

  // 5. Escape closes it.
  await page.keyboard.press('Escape');
  await expect(viewer).toHaveCount(0);

  // 6. Removing it asks first, then the initials are back.
  await view.click();
  await viewer.getByRole('button', { name: 'Remove' }).click();
  const confirm = page.getByRole('alertdialog', { name: `Remove ${firstName}’s photo?` });
  await confirm.getByRole('button', { name: 'Remove photo' }).click();
  await expect(page.getByText('Photo removed')).toBeVisible();
  await expect(summary.locator('[data-initials]')).toHaveCount(1);
  await expect(summary.getByRole('button', { name: 'Add photo' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Timeline' })).toContainText('Ada Admin removed the photo.');
});

test('someone outside the Follow-up unit sees the person in their care but can’t add a photo', async ({
  page,
  request,
}, testInfo) => {
  const firstName = uniqueLetters(testInfo);
  const person = await addPerson(request, 'admin', {
    first_name: firstName,
    last_name: 'Cared',
    phone: uniquePhone(testInfo).e164,
  });
  const asAdmin = { Authorization: `Bearer ${seeded().admin.token}`, Accept: 'application/json' };
  const assignees = await request.get(`${E2E_API_URL}/people/assignees?per_page=100`, { headers: asAdmin });
  const steward = (await assignees.json()).data.find((account) => account.name === 'Simi Steward');
  const handed = await request.post(`${E2E_API_URL}/people/${person.id}/assignment`, {
    headers: asAdmin,
    data: { user_id: steward.id },
  });
  expect(handed.status()).toBe(200);

  await signedInAs(page, 'ushering_leader');
  await page.goto(`/dashboard/first-timers/${person.id}`);
  await expect(page.getByRole('heading', { level: 1, name: `${firstName} Cared` })).toBeVisible();
  const summary = page.getByRole('region', { name: `${firstName} Cared`, exact: true });
  await expect(summary.locator('[data-initials]')).toHaveCount(1);
  await expect(summary.getByRole('button', { name: /photo/ })).toHaveCount(0);
});
