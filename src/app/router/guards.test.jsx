import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, anUsher } from '@/test/fixtures';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

describe('when the signed-in account can’t load', () => {
  const failAccount = () =>
    server.use(
      http.get(`${API}/me`, () =>
        HttpResponse.json(
          { message: 'Something went wrong on our side.', code: 'server_error', request_id: 'REQ-1' },
          { status: 500 },
        ),
      ),
    );
  const findHeading = () =>
    screen.findByRole('heading', { level: 1, name: 'We couldn’t load your account' }, { timeout: 5000 });

  test('a card in the middle of the screen says why, with the reference, Try again and Sign out', async () => {
    failAccount();
    renderWithApp({ route: '/dashboard', session: aSession() });

    await findHeading();
    expect(screen.getByRole('main')).toHaveClass('grid', 'min-h-dvh', 'place-items-center');
    expect(screen.getByText('Something went wrong on our side.')).toBeInTheDocument();
    expect(screen.getByText('Reference: REQ-1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
  });

  test('Try again loads the account once the server answers', async () => {
    failAccount();
    const { user } = renderWithApp({ route: '/dashboard', session: aSession() });
    await findHeading();

    server.use(http.get(`${API}/me`, () => HttpResponse.json({ data: aMe('admin') })));
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    await waitFor(() =>
      expect(
        screen.queryByRole('heading', { name: 'We couldn’t load your account' }),
      ).not.toBeInTheDocument(),
    );
  });

  test('Sign out leaves for the sign-in page even when the server can’t be reached (the account can’t load anyway)', async () => {
    failAccount();
    server.use(http.post(`${API}/auth/sign-out`, () => HttpResponse.error()));
    const { router, user } = renderWithApp({ route: '/dashboard', session: aSession() });

    await findHeading();

    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    await waitFor(() => expect(pathOf(router)).toBe('/sign-in'));
  });

  test('Sign out leaves for the sign-in page', async () => {
    failAccount();
    const { router, user } = renderWithApp({ route: '/dashboard', session: aSession() });
    await findHeading();

    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    await waitFor(() => expect(pathOf(router)).toBe('/sign-in'));
  });
});

describe('route guards', () => {
  test('a signed-out visitor to a staff page goes to sign-in', async () => {
    const { router } = renderWithApp({ route: '/dashboard/members' });
    await waitFor(() => expect(pathOf(router)).toBe('/sign-in'));
  });

  test("a Follow-up member can't open how a member signs in, which is for admins and Follow-up leaders (phase O)", async () => {
    renderWithApp({
      route: '/dashboard/members/01JPERSONBOLA0000000000000/account',
      session: aSession(),
      me: aMe('worker'),
    });
    expect(
      await screen.findByRole('heading', { name: 'You don’t have access to this page' }),
    ).toBeInTheDocument();
  });

  test.each(['/dashboard/first-timers', '/dashboard/members'])(
    "someone outside the Follow-up unit can't open %s (ADR 0022, phase O)",
    async (route) => {
      renderWithApp({ route, session: aSession(), me: anUsher() });
      expect(
        await screen.findByRole('heading', { name: 'You don’t have access to this page' }),
      ).toBeInTheDocument();
    },
  );

  test("a Follow-up member can't add a member, which is for admins (phase O)", async () => {
    renderWithApp({ route: '/dashboard/members/new', session: aSession(), me: aMe('worker') });
    expect(
      await screen.findByRole('heading', { name: 'You don’t have access to this page' }),
    ).toBeInTheDocument();
  });

  test('a super admin opens the admin’s pages in the one app (phase A)', async () => {
    const { router } = renderWithApp({ route: '/dashboard/members/new', session: aSession(), me: aMe('super_admin') });

    expect(await screen.findByRole('heading', { level: 1, name: 'Add a member' })).toBeInTheDocument();
    expect(pathOf(router)).toBe('/dashboard/members/new');
  });

  test('an emailed link opened while signed in says so, and works after signing out', async () => {
    const TOKEN = 'a'.repeat(64);
    server.use(
      http.get(`${API}/auth/password-links/${TOKEN}`, () =>
        HttpResponse.json({
          data: {
            purpose: 'invite',
            expires_at: new Date(Date.now() + 3600 * 1000).toISOString(),
            church: { name: 'GCCC Igando' },
            account: { name: 'Ada Obi', email: 'ada@example.com' },
          },
        }),
      ),
      http.post(`${API}/auth/sign-out`, () => new HttpResponse(null, { status: 204 })),
    );
    const { router, user } = renderWithApp({
      route: `/set-password/${TOKEN}`,
      session: aSession(),
      me: aMe('worker'),
    });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'You’re signed in as Ada Obi' }),
    ).toBeInTheDocument();
    expect(pathOf(router)).toBe(`/set-password/${TOKEN}`);

    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Set your password' })).toBeInTheDocument();
    expect(pathOf(router)).toBe(`/set-password/${TOKEN}`);
  });

  test('shows the session-ended message once after expiry, with no loop', async () => {
    const { router, queryClient } = renderWithApp({
      route: '/dashboard',
      session: aSession(),
      me: aMe('worker'),
    });
    await waitFor(() => expect(pathOf(router)).toBe('/dashboard'));

    server.use(
      http.get(`${API}/me`, () =>
        HttpResponse.json({ message: 'Sign in.', code: 'unauthenticated', request_id: 'R' }, { status: 401 }),
      ),
    );
    await queryClient.invalidateQueries({ queryKey: ['me'] });

    await waitFor(() => expect(pathOf(router)).toBe('/sign-in'));
    expect(await screen.findByText('Your session has ended. Sign in again.')).toBeInTheDocument();
    expect(screen.getAllByText('Your session has ended. Sign in again.')).toHaveLength(1);
    expect(pathOf(router)).toBe('/sign-in');
  });
});
