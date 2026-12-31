import { expect, test } from '@playwright/test';
import { expectAccessible, signedInAs } from './fixtures.js';

// Email settings (phase S, ADR 0055). The E2E server writes emails to a file
// (MAIL_MAILER=log), so batches can't be used here. The switch is the
// church's, shared by the projects running beside each other, so only the
// chromium project changes it.

/** The menu's link: in the sidebar, or on phones in the drawer the Menu button opens. */
async function openFromMenu(page, name) {
  // Drawn first: whether there's a Menu button can't be told from a blank page.
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Main' });
  if (!(await nav.isVisible())) await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await nav.getByRole('link', { name }).click();
}

test('an admin opens Email settings from the menu, sees how email goes and sends a test email', async ({ page }) => {
  await signedInAs(page, 'admin');
  await page.goto('/dashboard');
  await openFromMenu(page, 'Email settings');

  await expect(page.getByRole('heading', { level: 1, name: 'Email settings' })).toBeVisible();
  const facts = page.getByRole('region', { name: 'How email is set up' });
  await expect(facts).toContainText('Not sent: written to a file on the server');
  await expect(page.getByRole('switch', { name: 'Send group emails in batches' })).toBeDisabled();
  await expect(page.getByRole('checkbox', { name: 'As a batch' })).toBeDisabled();
  await expectAccessible(page);

  await page.getByRole('textbox', { name: /Addresses/ }).fill('test-email@e2e.test');
  await page.getByRole('button', { name: 'Send test email' }).click();
  await expect(page.getByText('Test email sent.')).toBeVisible();
});

test('counting opens and clicks stays on once turned on, and goes off again', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium', 'The church’s switches are changed by the chromium project only.');
  await signedInAs(page, 'admin');
  await page.goto('/dashboard/settings/email');
  const tracking = page.getByRole('switch', { name: 'Count opens and clicks' });
  await expect(tracking).not.toBeChecked();

  // Pressed by its words, as a person would: the track drawn over the hidden box takes the click.
  await page.getByText('Count opens and clicks', { exact: true }).click();
  await expect(page.getByText('Opens and clicks are counted now.')).toBeVisible();
  await page.reload();
  await expect(tracking).toBeChecked();

  await page.getByText('Count opens and clicks', { exact: true }).click();
  await expect(page.getByText('Opens and clicks aren’t counted now.')).toBeVisible();
  await page.reload();
  await expect(tracking).not.toBeChecked();
});

// Nothing is saved here: the settings are the church's, and trying them would email someone.
test('a super admin opens what email goes through, and each service asks for its own details (ADR 0059)', async ({ page }) => {
  await signedInAs(page, 'super_admin');
  await page.goto('/dashboard/settings/email');
  await expect(page.getByRole('region', { name: 'ZeptoMail’s reports' })).toContainText('there are no reports to receive');

  await page.getByRole('button', { name: 'Change service or address' }).click();
  const dialog = page.getByRole('dialog', { name: 'Change what email goes through' });
  await expect(dialog.getByLabel('API address')).toBeVisible();
  await expectAccessible(page);
  await dialog.getByText('Another mail server', { exact: true }).click();
  await expect(dialog.getByLabel('Mail server', { exact: true })).toBeVisible();
  await expect(dialog.getByLabel('API address')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Test and save' }).click();
  await expect(dialog.getByText('Enter the username the mail server gave you.')).toBeVisible();
  await expectAccessible(page);
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('region', { name: 'How email is set up' })).toContainText('Set on the server.');
});

test('a Follow-up leader can’t open Email settings', async ({ page }) => {
  await signedInAs(page, 'leader');
  await page.goto('/dashboard/settings/email');
  await expect(page.getByRole('heading', { level: 1, name: 'You don’t have access to this page' })).toBeVisible();
});
