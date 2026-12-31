import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { readSession } from '@/lib/api/token';
import { aMe, anAccessToken } from '@/test/fixtures';
import { pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const googleIsOn = () => server.use(http.get(`${API}/auth/providers`, () => HttpResponse.json({ data: { google: true } })));

describe('Continue with Google (2C item 2)', () => {
  test('isn’t offered while Google sign-in isn’t set up', async () => {
    renderWithApp({ route: '/sign-in' });

    await screen.findByRole('button', { name: 'Sign in' });
    expect(screen.queryByRole('link', { name: /Continue with Google/ })).toBeNull();
  });

  test('goes to the API’s Google start, with nothing to choose (phase A)', async () => {
    googleIsOn();
    renderWithApp({ route: '/sign-in' });

    const button = await screen.findByRole('link', { name: /Continue with Google/ });
    expect(button).toHaveAttribute('href', `${API}/auth/google/redirect`);
  });

  test.each([
    ['cancelled', 'You didn’t finish signing in with Google.'],
    ['expired', 'That took too long. Try Continue with Google again.'],
    ['no_account', 'That Google account isn’t linked to an active account here. Sign in with your email and password, or ask your admin.'],
    ['failed', 'We couldn’t sign you in with Google. Try again, or use your email and password.'],
  ])('says why it came back (%s)', async (reason, message) => {
    renderWithApp({ route: `/sign-in?google=${reason}` });

    expect(await screen.findByText(message)).toBeInTheDocument();
  });

  test('swaps the hand-off code for a session, once, and goes home', async () => {
    let calls = 0;
    let sent = null;
    server.use(
      http.post(`${API}/auth/google/exchange`, async ({ request }) => {
        calls += 1;
        sent = await request.json();
        return HttpResponse.json({ data: anAccessToken(aMe('worker')) });
      }),
    );
    const { router } = renderWithApp({ route: '/sign-in/google#code=the-handoff' });

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard'));
    expect(sent).toEqual({ code: 'the-handoff' });
    expect(calls).toBe(1);
    expect(readSession()).toMatchObject({ kind: 'staff' });
  });

  test('starts a super admin’s session like anyone’s (phase A)', async () => {
    server.use(
      http.post(`${API}/auth/google/exchange`, () => HttpResponse.json({ data: anAccessToken(aMe('super_admin')) })),
    );
    const { router } = renderWithApp({ route: '/sign-in/google#code=the-handoff' });

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard'));
    expect(readSession()).toMatchObject({ kind: 'staff' });
  });

  test('says so when the hand-off is used or out of date', async () => {
    server.use(
      http.post(`${API}/auth/google/exchange`, () =>
        HttpResponse.json(
          { message: 'Invalid.', code: 'validation_failed', errors: { code: ['This sign-in has expired. Try Continue with Google again.'] } },
          { status: 422 },
        ),
      ),
    );
    renderWithApp({ route: '/sign-in/google#code=old' });

    expect(await screen.findByText('This sign-in has expired. Try Continue with Google again.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to sign in' })).toHaveAttribute('href', '/sign-in');
  });
});
