import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, paginated } from '@/test/fixtures';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Phase A: the signed-in app lives under /dashboard; the public pages need no church.
describe('the app’s addresses (phase A)', () => {
  test('the signed-in app lives under /dashboard', async () => {
    server.use(http.post(`${API}/people/search`, () => HttpResponse.json(paginated([]))));
    renderWithApp({ route: '/dashboard/first-timers', session: aSession(), me: aMe('worker') });
    expect(await screen.findByRole('heading', { level: 1, name: 'First timers' })).toBeInTheDocument();
  });

  test('/ is the homepage, for visitors and the signed in alike (phase H)', async () => {
    const { router, unmount } = renderWithApp({ route: '/' });
    // The homepage's chunks are large: the first wait allows for a busy, parallel run.
    expect(await screen.findByRole('heading', { level: 1 }, { timeout: 10_000 })).toBeInTheDocument();
    expect(pathOf(router)).toBe('/');
    unmount();

    const signedIn = renderWithApp({ route: '/', session: aSession(), me: aMe('worker') });
    expect((await screen.findAllByRole('button', { name: 'Account menu: Ada Obi' }, { timeout: 10_000 })).length).toBeGreaterThan(0);
    expect(pathOf(signedIn.router)).toBe('/');
  });

  test.each(['/c/ojodu/first-timer', '/join/ojodu/abc', '/super-admin/churches', '/today', '/people'])(
    'old addresses land on the not-found page (%s)',
    async (route) => {
      renderWithApp({ route, session: aSession(), me: aMe('admin') });

      expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    },
  );

  // Follow-up became First timers, and the Glory Team page Members (phase O): no redirects, nothing is deployed.
  test.each([
    '/dashboard/people',
    '/dashboard/people/new',
    '/dashboard/settings/accounts',
    '/dashboard/account',
    '/dashboard/bookings',
    '/dashboard/settings/join-requests',
    '/dashboard/forms',
    '/dashboard/settings/verses',
  ])(
    'the addresses before phase O land on the not-found page (%s)',
    async (route) => {
      renderWithApp({ route, session: aSession(), me: aMe('admin') });

      expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    },
  );

  test('there is no set-up page: the church is there from the start (phase N)', async () => {
    renderWithApp({ route: '/dashboard/setup', session: aSession(), me: aMe('super_admin') });

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });

  test('the public first-timer form is at /first-timer', async () => {
    server.use(
      http.get(`${API}/public/first-timer-form`, () =>
        HttpResponse.json({
          data: { church: { name: 'GCCC Ibadan', country_code: 'NG', timezone: 'Africa/Lagos', city: 'Ibadan', links: [] }, questions: [] },
        }),
      ),
    );
    renderWithApp({ route: '/first-timer' });

    expect(await screen.findByRole('heading', { level: 1, name: 'Welcome to GCCC Ibadan' })).toBeInTheDocument();
  });
});
