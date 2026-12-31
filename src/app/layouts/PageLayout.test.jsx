import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aChurchProfile } from '@/test/fixtures';
import { renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Owner, 2026-12-11: "add home link to auth pages (clicking logo or home icon button)".
describe('PageLayout', () => {
  test('the sign-in pages lead home: by the church’s mark and by a Home button', async () => {
    renderWithApp({ route: '/sign-in' });

    await screen.findByRole('heading', { name: 'Welcome back' });
    const home = screen.getAllByRole('link', { name: /homepage/i });
    expect(home).toHaveLength(2);
    for (const link of home) expect(link).toHaveAttribute('href', '/');
  });

  test('the mark’s link is named for the church’s homepage, not its picture', async () => {
    renderWithApp({ route: '/sign-in' });

    expect(await screen.findByRole('link', { name: 'GCCC Ibadan homepage' })).toBeInTheDocument();
  });

  test('until the church’s details load, a block stands in for its mark, above the page and in the footer: never the default first', async () => {
    server.use(http.get(`${API}/church/profile`, () => new Promise(() => {})));
    renderWithApp({ route: '/sign-in' });

    const mark = await screen.findByRole('link', { name: 'GCCC Ibadan homepage' });
    expect(mark.querySelector('[data-logo-skeleton]')).not.toBeNull();
    expect(screen.getByRole('contentinfo').querySelector('[data-logo-skeleton]')).not.toBeNull();
    expect(document.querySelector('img')).toBeNull();
  });

  test('…and the default mark once they can’t', async () => {
    server.use(http.get(`${API}/church/profile`, () => HttpResponse.json({ message: 'Down' }, { status: 500 })));
    renderWithApp({ route: '/sign-in' });

    const mark = await screen.findByRole('link', { name: 'GCCC Ibadan homepage' });
    await waitFor(() => expect(mark.querySelector('img')).toHaveAttribute('src', '/images/logo/gccc.png'));
  });

  test('the Home button has a row of its own, clear of the notch, so a wide logo never sits under it', async () => {
    renderWithApp({ route: '/sign-in' });

    const button = await screen.findByRole('link', { name: 'Homepage' });
    expect(button.className).not.toContain('absolute');
    expect(button.parentElement.className).toContain('env(safe-area-inset-top)');
    expect(button.parentElement.className).toContain('env(safe-area-inset-left)');
  });

  test('the first-timer form passed along a church tablet keeps people on it: no way home', async () => {
    renderWithApp({ route: '/first-timer' });

    await screen.findByRole('heading', { level: 1 }, { timeout: 10_000 });
    expect(screen.queryByRole('link', { name: /homepage/i })).not.toBeInTheDocument();
  });

  test('an address that doesn’t exist is in the same frame, with the way home', async () => {
    renderWithApp({ route: '/no-such-page' });

    expect(await screen.findByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Go to the start' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Homepage' })).toHaveAttribute('href', '/');
  });
});

// Phase Q (owner, 2026-12-16): every page outside the dashboard and the website has the dashboard's footer.
describe('the footer of the other pages', () => {
  test.each(['/sign-in', '/forgot-password', '/first-timer', '/join/a-token', '/emails/stop?token=t', '/no-such-page'])(
    '%s: the church’s logo and copyright, nothing else',
    async (route) => {
      server.use(
        http.get(`${API}/church/profile`, () =>
          HttpResponse.json({
            data: aChurchProfile({
              name: 'GCCC Ibadan',
              address: '12 Church Street',
              contact_phone: '+2348031234567',
              contact_email: 'hello@gcccibadan.org',
              socials: [{ network: 'facebook', label: 'Facebook', url: 'https://facebook.com/gccc' }],
            }),
          }),
        ),
      );
      renderWithApp({ route });

      await screen.findByRole('heading', { level: 1 }, { timeout: 10_000 });
      const footers = screen.getAllByRole('contentinfo');
      expect(footers).toHaveLength(1);
      const footer = footers[0];
      await waitFor(() => expect(footer).toHaveTextContent(/^© \d{4} GCCC Ibadan\. All rights reserved\.$/));
      expect(within(footer).getByRole('img', { name: 'GCCC Ibadan logo' })).toBeInTheDocument();
      expect(within(footer).queryByRole('link')).not.toBeInTheDocument();
      expect(within(footer).queryByRole('list')).not.toBeInTheDocument();
    },
  );
});
