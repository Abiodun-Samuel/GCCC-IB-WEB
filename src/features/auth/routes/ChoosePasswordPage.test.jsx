import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { readSession } from '@/lib/api/token';
import { aMe, aSignedInPerson, paginated } from '@/test/fixtures';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const STARTER = aSignedInPerson('first_timer', { access: { must_change_password: true } });

/** Answers PUT /me/password and records what was sent. */
const answerPassword = (status = 204, body = null) => {
  const seen = { body: null };
  server.use(
    http.put(`${API}/me/password`, async ({ request }) => {
      seen.body = await request.json();
      return body ? HttpResponse.json(body, { status }) : new HttpResponse(null, { status });
    }),
  );
  return seen;
};

async function choose(user, { current = '0803 123 4567', password = 'a brand new password' } = {}) {
  await user.type(await screen.findByLabelText('Your phone number'), current);
  await user.type(screen.getByLabelText('New password'), password);
  await user.type(screen.getByLabelText('Type it again'), password);
  await user.click(screen.getByRole('button', { name: 'Save password' }));
}

describe('ChoosePasswordPage (phase B)', () => {
  test('a starter password lands on Choose your own password, from any signed-in page', async () => {
    const { router } = renderWithApp({ route: '/dashboard/profile', session: aSession(), me: STARTER });

    await waitFor(() => expect(pathOf(router)).toBe('/choose-password'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Choose your own password' })).toBeInTheDocument();
    expect(screen.getByText(/You signed in with your phone number/)).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: /Main/ })).not.toBeInTheDocument();
  });

  test('choosing a password sends it and asks to sign in with it', async () => {
    const seen = answerPassword();
    const { router, user } = renderWithApp({ route: '/choose-password', session: aSession(), me: STARTER });

    await choose(user);

    await waitFor(() => expect(pathOf(router)).toBe('/sign-in'));
    expect(seen.body).toEqual({
      current_password: '0803 123 4567',
      password: 'a brand new password',
      password_confirmation: 'a brand new password',
    });
    expect(readSession()).toBeNull();
    expect(await screen.findByText('Password changed. Sign in again.')).toBeInTheDocument();
  });

  test('shows the server’s reasons under the fields', async () => {
    answerPassword(422, {
      message: 'Choose a password that isn’t your phone number.',
      code: 'validation_failed',
      errors: { password: ['Choose a password that isn’t your phone number.'] },
    });
    const { user } = renderWithApp({ route: '/choose-password', session: aSession(), me: STARTER });

    await choose(user, { password: '+2348031234567' });

    expect(await screen.findByText('Choose a password that isn’t your phone number.')).toBeInTheDocument();
  });

  test('someone with their own password goes home', async () => {
    const { router } = renderWithApp({ route: '/choose-password', session: aSession(), me: aMe('worker') });

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard'));
  });

  test('a signed-out visitor is sent to sign in', async () => {
    const { router } = renderWithApp({ route: '/choose-password' });

    await waitFor(() => expect(pathOf(router)).toBe('/sign-in'));
  });

  test('when the API says a password must be chosen first, any page goes to Choose your own password', async () => {
    server.use(
      http.post(`${API}/people/search`, () =>
        HttpResponse.json(
          { message: 'Choose your own password first.', code: 'password_change_required' },
          { status: 403 },
        ),
      ),
      http.get(`${API}/people/assignees`, () => HttpResponse.json(paginated([]))),
    );
    const { router } = renderWithApp({ route: '/dashboard/first-timers', session: aSession(), me: aMe('worker') });

    await waitFor(() => expect(pathOf(router)).toBe('/choose-password'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Choose your own password' })).toBeInTheDocument();
  });
});
