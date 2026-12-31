import { screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { renderWithApp } from '@/test/render';

// The website's inner pages open with one hero (owner, 2026-12-30: "design an
// hero section for inner pages … exlude auth or join page", ADR 0068).
const FIRST = { timeout: 10_000 };

const heroOf = (heading) => heading.closest('header')?.querySelector('[data-logo-waves]');

describe('the inner pages’ hero', () => {
  test.each([
    ['/about', 'About us'],
    ['/sermons', 'Sermons'],
    ['/gallery', 'Gallery'],
    ['/contact', 'Contact us'],
    ['/forms', 'Reach out to us'],
    ['/privacy', 'How we look after your details'],
  ])('%s opens with it', async (route, title) => {
    renderWithApp({ route });

    const heading = await screen.findByRole('heading', { level: 1, name: title }, FIRST);
    expect(heroOf(heading)).toBeTruthy();
    // Part of the page, under the header: Skip to content lands before it.
    expect(within(screen.getByRole('main')).getByRole('heading', { level: 1 })).toBe(heading);
    // The same width on every page (owner, 2026-12-30: "same container width to ensure uniformity").
    const widths = [...screen.getByRole('main').querySelectorAll('[data-page-body]')];
    expect(widths.length).toBeGreaterThan(1);
    for (const width of widths) expect(width).toHaveClass('container');
  });

  test.each([['/sign-in'], ['/forgot-password'], ['/first-timer']])('%s doesn’t', async (route) => {
    renderWithApp({ route });

    await screen.findByRole('heading', { level: 1 }, FIRST);
    expect(document.querySelector('[data-logo-waves]')).toBeNull();
  });
});
