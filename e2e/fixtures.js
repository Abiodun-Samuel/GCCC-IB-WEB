import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config.js';

/** The password E2eSeeder gives every seeded account. */
export const PASSWORD = 'e2e-password-123!';

/** The church ChurchSeeder makes (ADR 0044): its name everywhere, and the short form the API works out from it. */
export const CHURCH = { name: 'GCCC Ibadan', shortName: 'GCCC Ib' };

const sessionFile = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../api/storage/app/e2e/session.json',
);

/**
 * What E2eSeeder wrote: the tokens of the admin, the Follow-up leader, a Follow-up member (worker),
 * an usher and the ushers' leader, Media's leader, the long-named admin, the super admin, a first timer who chose a
 * password and one still on their starter password (phase B), and the join link.
 */
export const seeded = () => JSON.parse(readFileSync(sessionFile, 'utf8'));

/**
 * Starts the page signed in, the way the app stores a session after sign-in
 * (one kind of session for everyone, the super admin too: phase A).
 * @param {import('@playwright/test').Page} page
 * @param {'admin' | 'leader' | 'worker' | 'usher' | 'ushering_leader' | 'media_leader' | 'long_admin' | 'super_admin' | 'first_timer' | 'starter'} who
 */
export async function signedInAs(page, who) {
  await signedInWith(page, seeded()[who]);
}

/**
 * Starts the page signed in with one seeded session (for example the worker's
 * own sign-out sessions, `seeded().sign_out[project]`).
 * @param {import('@playwright/test').Page} page
 * @param {{ token: string, expires_at: string }} seededSession
 */
export async function signedInWith(page, { token, expires_at }) {
  await page.addInitScript(
    (value) => window.localStorage.setItem('gccc_followup.session', value),
    JSON.stringify({ token, expires_at, kind: 'staff' }),
  );
}

/**
 * Starts the page in a theme, as if chosen before (`gccc_followup.theme`).
 * @param {import('@playwright/test').Page} page
 * @param {'light' | 'dark' | 'system'} choice
 */
export async function setTheme(page, choice) {
  await page.addInitScript((value) => window.localStorage.setItem('gccc_followup.theme', value), choice);
}

/**
 * Opens the theme menu: in the header from 640px, in the menu drawer below.
 * @param {import('@playwright/test').Page} page
 */
export async function openThemeMenu(page) {
  const inHeader = page.getByRole('banner').getByRole('button', { name: 'Theme' });
  if (await inHeader.isVisible()) {
    await inHeader.click();
    return;
  }
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: 'Theme' }).click();
}

/**
 * Fails on any WCAG 2.0, 2.1 or 2.2 A/AA violation axe finds on the page.
 * First it lets running CSS transitions end (say, links fading to the dark
 * theme's colours over 150 ms), so axe measures the colours people see, not
 * a frame halfway. Only transitions: endless animations (skeletons) never end.
 *
 * Then it scrolls the page to the top, unless a modal is open (it keeps its
 * own scroll). axe's target-size check fails any field the sticky header
 * half-covers, and that depends only on where the last click or fill left the
 * page scrolled; at the top the header covers nothing, and every control on
 * the page is still measured.
 * @param {import('@playwright/test').Page} page
 * @param {{ disableRules?: string[] }} [options] axe rules to leave out, each with its reason at the call
 */
export async function expectAccessible(page, { disableRules = [] } = {}) {
  // Axe reads colours as they are: wait for every animation that ends (transitions, the homepage's
  // entrance) so a button half faded in isn't taken for one too faint. The endless ones (the hero's
  // drifting photos) never end, so they're left to run.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
        .map((animation) => animation.finished.catch(() => {})),
    ),
  );
  await page.evaluate(() => {
    if (!document.querySelector('[aria-modal="true"]')) window.scrollTo({ top: 0, behavior: 'instant' });
  });
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .disableRules(disableRules)
    .analyze();
  const violations = results.violations.map(
    (violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(' | ')}`,
  );
  expect(violations).toEqual([]);
}

/**
 * Text no other project or run uses, so journeys running side by side don't collide.
 * @param {import('@playwright/test').TestInfo} testInfo
 * @param {string} label
 */
export const uniqueName = (testInfo, label) =>
  `${label}-${testInfo.project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;

/**
 * A letters-only unique word for names (person names may not hold digits).
 * @param {import('@playwright/test').TestInfo} testInfo
 */
export const uniqueLetters = (testInfo) => {
  const letters = (text) => [...text].map((c) => (/[0-9]/.test(c) ? 'abcdefghij'[Number(c)] : c)).join('');
  const project = testInfo.project.name.toLowerCase().replace(/[^a-z]+/g, '');
  const word = `${project}${letters(Date.now().toString(36))}`;
  return word.charAt(0).toUpperCase() + word.slice(1);
};

/**
 * Picks an option from one of the app's dropdowns (react-aria Select).
 * @param {import('@playwright/test').Locator | import('@playwright/test').Page} scope
 * @param {import('@playwright/test').Page} page
 */
export async function choose(scope, page, label, option) {
  await scope.getByRole('button', { name: new RegExp(label) }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

/**
 * The project's name as a slug ('Mobile Safari' → 'mobile-safari'), matching
 * E2eSeeder's per-project accounts (leaving-<slug>@e2e.test).
 * @param {import('@playwright/test').TestInfo} testInfo
 */
export const projectSlug = (testInfo) => testInfo.project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/**
 * A Nigerian mobile number no other project or run uses, both as typed
 * locally and in E.164 (seeded people use 0803 111 0xxx, so these never clash).
 * @param {import('@playwright/test').TestInfo} testInfo
 */
export function uniquePhone(testInfo) {
  const project = [...testInfo.project.name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 10;
  const digits = `${project}${String(Date.now() % 100000).padStart(5, '0')}${Math.floor(Math.random() * 10)}`;
  return { national: `0809${digits}`, e164: `+234809${digits}` };
}

const ZONE = 'Africa/Lagos';

/**
 * A day from today in the seeded church's zone: as typed into a date field
 * (DDMMYYYY), as a booking shows it ("Fri 11 Dec"), and as a date shows it
 * ("11 Dec 2026").
 * @param {number} daysAhead
 */
export function lagosDay(daysAhead) {
  const date = new Date(Date.now() + daysAhead * 86_400_000);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, day: '2-digit', month: '2-digit', year: 'numeric' })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  const shown = new Intl.DateTimeFormat('en-GB', {
    timeZone: ZONE,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
    .format(date)
    .replace(',', '');
  const day = new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, day: 'numeric', month: 'short', year: 'numeric' }).format(date);
  return { typed: `${parts.day}${parts.month}${parts.year}`, shown, day };
}

/**
 * Types a day into a date field's segments (day, month, year: the field is en-GB).
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').Locator} scope
 * @param {string} label
 * @param {string} typed DDMMYYYY
 */
export async function typeDay(page, scope, label, typed) {
  await scope.getByRole('group', { name: label }).getByRole('spinbutton').first().click();
  await page.keyboard.type(typed);
}

/**
 * Adds a person through the API as a seeded account, with consent. Resolves to the person.
 * @param {import('@playwright/test').APIRequestContext} request
 * @param {'admin' | 'leader' | 'worker'} who
 * @param {Record<string, unknown>} person at least first_name and phone
 */
export async function addPerson(request, who, person) {
  const response = await request.post(`${E2E_API_URL}/people`, {
    headers: { Authorization: `Bearer ${seeded()[who].token}`, Accept: 'application/json' },
    data: { gender: 'female', consent: true, source: 'outreach', ...person },
  });
  expect(response.status()).toBe(201);
  return (await response.json()).data;
}

/**
 * A member's person ID, found by their name through POST /members/search as a seeded account
 * (phase O: a member's sign-in page is /dashboard/members/{person}/account).
 * @param {import('@playwright/test').APIRequestContext} request
 * @param {'admin' | 'super_admin' | 'leader'} who
 * @param {string} name their whole name, as the list shows it
 */
export async function memberIdByName(request, who, name) {
  const response = await request.post(`${E2E_API_URL}/members/search`, {
    headers: { Authorization: `Bearer ${seeded()[who].token}`, Accept: 'application/json' },
    data: { search: name },
  });
  expect(response.ok()).toBeTruthy();
  const match = (await response.json()).data.find((member) => member.name === name);
  expect(match, `${name} among the members`).toBeTruthy();
  return match.id;
}
