import { copyFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config.js';
import { expectAccessible, seeded, signedInAs, uniqueName } from './fixtures.js';

// Pictures in emails (phase B, spec 17.4): uploaded from the editor into the
// library (the in-memory store here, LOGO_STORE=fake), put in a template, and
// kept while anything uses them.

const LOGO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'fixtures/logo.png');

test('a picture goes into a template, can’t be deleted while it’s there, and can once it isn’t', async ({ page, request }, testInfo) => {
  const templateName = uniqueName(testInfo, 'Picnic');
  // A file name of this run's own, so the journeys running side by side find their own picture.
  const fileName = `${uniqueName(testInfo, 'picnic')}.png`;
  const file = testInfo.outputPath(fileName);
  copyFileSync(LOGO, file);

  await signedInAs(page, 'leader');
  await page.goto('/dashboard/messages/templates/new');
  await page.getByLabel('Name').fill(templateName);
  await page.getByLabel(/Subject/).fill('Picnic on Saturday');
  await page.getByRole('textbox', { name: 'Message' }).click();
  await page.keyboard.type('Come with your family.');

  await page.getByRole('button', { name: 'Picture' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add a picture' });
  await dialog.locator('input[type="file"]').setInputFiles(file);
  await expect(dialog.getByText(fileName)).toBeVisible();
  await dialog.getByLabel(/^Describe the picture/).fill('Our church picnic');
  await expectAccessible(page);
  await dialog.getByRole('button', { name: 'Insert' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('textbox', { name: 'Message' }).getByRole('img', { name: 'Our church picnic' })).toBeVisible();
  await page.getByRole('button', { name: 'Save template' }).click();
  await expect(page.getByText('Template saved')).toBeVisible();

  // The Images page says where it's used, and Delete only says so.
  await page.goto('/dashboard/messages/images');
  await expect(page.getByRole('heading', { level: 1, name: 'Images' })).toBeVisible();
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { level: 2, name: fileName }) });
  await expect(card).toContainText(`${templateName} (template)`);
  await expectAccessible(page);
  await card.getByRole('button', { name: `Delete ${fileName}` }).click();
  const inUse = page.getByRole('dialog', { name: `“${fileName}” is still in use` });
  await expect(inUse).toContainText(`${templateName} (template)`);
  await inUse.getByRole('button', { name: 'OK' }).click();

  // The API refuses too, naming the template.
  const headers = { Authorization: `Bearer ${seeded().leader.token}`, Accept: 'application/json' };
  const library = await (await request.get(`${E2E_API_URL}/email-images`, { headers })).json();
  const picture = library.data.find((image) => image.file_name === fileName);
  const refused = await request.delete(`${E2E_API_URL}/email-images/${picture.id}`, { headers });
  expect(refused.status()).toBe(409);
  expect((await refused.json()).details.uses).toEqual([expect.objectContaining({ type: 'template', name: templateName })]);

  // Once the template is gone, the picture can go.
  await page.goto('/dashboard/messages?tab=templates');
  await page.getByRole('button', { name: `Actions for ${templateName}` }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete template' }).click();
  await expect(page.getByText('Template deleted')).toBeVisible();

  await page.goto('/dashboard/messages/images');
  await expect(card).toContainText('Not in any template or email waiting to go.');
  await card.getByRole('button', { name: `Delete ${fileName}` }).click();
  const confirm = page.getByRole('alertdialog', { name: `Delete “${fileName}”?` });
  await expect(confirm).toContainText('Emails already sent with it will show an empty space where it was.');
  await confirm.getByRole('button', { name: 'Delete picture' }).click();
  await expect(page.getByText('Picture deleted')).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: fileName })).toHaveCount(0);
});
