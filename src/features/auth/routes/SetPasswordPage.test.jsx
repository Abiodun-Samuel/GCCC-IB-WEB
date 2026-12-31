import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const TOKEN = 'a'.repeat(64);
const EXPIRED = 'This link has expired or was already used';

const aLink = (purpose = 'invite') => ({
  purpose,
  expires_at: new Date(Date.now() + 3600 * 1000).toISOString(),
  church: { name: 'GCCC Ojodu' },
  account: { name: 'Ada Obi', email: 'ada@example.com' },
});

const serveLink = (link = aLink()) =>
  server.use(http.get(`${API}/auth/password-links/${TOKEN}`, () => HttpResponse.json({ data: link })));

const answerSetPassword = (status, body) => {
  const seen = { body: null, calls: 0 };
  server.use(
    http.post(`${API}/auth/password`, async ({ request }) => {
      seen.calls += 1;
      seen.body = await request.json();
      return status === 204 ? new HttpResponse(null, { status }) : HttpResponse.json(body, { status });
    }),
  );
  return seen;
};

async function choose(user, password = 'a long password', confirmation = password) {
  await user.type(await screen.findByLabelText('New password'), password);
  await user.type(screen.getByLabelText('Type it again'), confirmation);
  await user.click(screen.getByRole('button', { name: 'Save password' }));
}

describe('SetPasswordPage', () => {
  test('a valid invite link shows who and where', async () => {
    serveLink();
    renderWithApp({ route: `/set-password/${TOKEN}` });

    expect(await screen.findByRole('heading', { level: 1, name: 'Set your password' })).toBeInTheDocument();
    expect(await screen.findByText('Set a password for ada@example.com at GCCC Ojodu.')).toBeInTheDocument();
  });

  test('a reset link asks for a new password, at the reset address too', async () => {
    serveLink(aLink('reset'));
    renderWithApp({ route: `/reset-password/${TOKEN}` });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Choose a new password' }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText('Choose a new password for ada@example.com at GCCC Ojodu.'),
    ).toBeInTheDocument();
  });

  test('a 404 shows the expired state, with a way to get a new link', async () => {
    server.use(
      http.get(`${API}/auth/password-links/${TOKEN}`, () =>
        HttpResponse.json({ message: 'Not found.', code: 'not_found', request_id: 'R' }, { status: 404 }),
      ),
    );
    renderWithApp({ route: `/set-password/${TOKEN}` });

    expect(await screen.findByRole('heading', { level: 1, name: EXPIRED })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Get a new link' })).toHaveAttribute('href', '/forgot-password');
  });

  test('passwords that don’t match make no request', async () => {
    serveLink();
    const seen = answerSetPassword(204);
    const { user } = renderWithApp({ route: `/set-password/${TOKEN}` });

    await choose(user, 'a long password', 'a long passwork');

    expect(await screen.findByText('Passwords don’t match.')).toBeInTheDocument();
    expect(seen.calls).toBe(0);
  });

  test('success goes to sign-in with a notice', async () => {
    serveLink();
    const seen = answerSetPassword(204);
    const { router, user } = renderWithApp({ route: `/set-password/${TOKEN}` });

    await choose(user);

    await waitFor(() => expect(pathOf(router)).toBe('/sign-in'));
    expect(await screen.findByText('Password saved. Sign in with your new password.')).toBeInTheDocument();
    expect(seen.body).toEqual({
      token: TOKEN,
      password: 'a long password',
      password_confirmation: 'a long password',
    });
  });

  test('invalid_link on saving shows the expired state', async () => {
    serveLink();
    answerSetPassword(422, { message: 'This link has expired.', code: 'invalid_link', request_id: 'R' });
    const { user } = renderWithApp({ route: `/set-password/${TOKEN}` });

    await choose(user);

    expect(await screen.findByRole('heading', { level: 1, name: EXPIRED })).toBeInTheDocument();
  });

  test('a server password message shows under the field', async () => {
    serveLink();
    const message = 'This password has appeared in a data leak. Choose a different one.';
    answerSetPassword(422, {
      message,
      code: 'validation_failed',
      errors: { password: [message] },
      request_id: 'R',
    });
    const { user } = renderWithApp({ route: `/set-password/${TOKEN}` });

    await choose(user);

    await waitFor(() =>
      expect(screen.getByLabelText('New password')).toHaveAccessibleDescription(
        expect.stringContaining(message),
      ),
    );
  });
});
