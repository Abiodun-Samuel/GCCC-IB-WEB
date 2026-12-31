import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { readSession } from '@/lib/api/token';
import { aMe, anAccessToken, aSignedInPerson } from '@/test/fixtures';
import { pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

/** Answers POST /auth/sign-in and records what was sent. */
const answerSignIn = (status, body, headers) => {
  const seen = { body: null, calls: 0 };
  server.use(
    http.post(`${API}/auth/sign-in`, async ({ request }) => {
      seen.calls += 1;
      seen.body = await request.json();
      return HttpResponse.json(body, { status, headers });
    }),
  );
  return seen;
};

const inTenMinutes = () => new Date(Date.now() + 10 * 60 * 1000).toISOString();

async function signIn(user, { email = 'ada@example.com', password = 'a long password' } = {}) {
  await user.type(await screen.findByLabelText('Email'), email);
  await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('SignInPage', () => {
  test('greets with Welcome back and says what to do', async () => {
    renderWithApp({ route: '/sign-in' });
    expect(await screen.findByRole('heading', { level: 1, name: 'Welcome back' })).toBeInTheDocument();
    expect(screen.getByText('Sign in with your email and password.')).toBeInTheDocument();
  });

  test('a worker gets a 200 and goes to /dashboard, with a session saved', async () => {
    const seen = answerSignIn(200, { data: anAccessToken(aMe('worker')) });
    const { router, user } = renderWithApp({ route: '/sign-in' });

    await signIn(user);

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard'));
    expect(seen.body).toEqual({ email: 'ada@example.com', password: 'a long password' });
    expect(readSession()).toMatchObject({ kind: 'staff', token: '1|token-value' });
    expect(await screen.findByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening), Ada$/ })).toBeInTheDocument();
  });

  test('a starter password lands on Choose your own password (phase B)', async () => {
    answerSignIn(200, {
      data: anAccessToken(aSignedInPerson('first_timer', { access: { must_change_password: true } })),
    });
    const { router, user } = renderWithApp({ route: '/sign-in' });
    expect(await screen.findByText('First time? Use your phone number.')).toBeInTheDocument();

    await signIn(user, { password: '0803 123 4567' });

    await waitFor(() => expect(pathOf(router)).toBe('/choose-password'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Choose your own password' })).toBeInTheDocument();
  });

  test('after signing in, returns to the page that asked for it', async () => {
    answerSignIn(200, { data: anAccessToken(aMe('worker')) });
    const { router, user } = renderWithApp({ route: '/dashboard/profile' });
    await waitFor(() => expect(pathOf(router)).toBe('/sign-in'));

    await signIn(user);

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/profile'));
  });

  test('an admin gets a 202 and goes to /sign-in/code', async () => {
    answerSignIn(202, { data: { challenge_id: '01JCHALLENGE00000000000000', expires_at: inTenMinutes() } });
    const { router, user } = renderWithApp({ route: '/sign-in' });

    await signIn(user);

    await waitFor(() => expect(pathOf(router)).toBe('/sign-in/code'));
    expect(await screen.findByText(/Enter the 6-digit code we sent to ada@example.com/)).toBeInTheDocument();
    // Nothing about the sign-in goes into browser history, which survives reloads.
    expect(JSON.stringify(router.state.location.state ?? {})).not.toMatch(/01JCHALLENGE|ada@example.com/);
    expect(readSession()).toBeNull();
  });

  test('a 422 email message shows under the field', async () => {
    const message = 'These details don’t match our records.';
    answerSignIn(422, { message, code: 'validation_failed', errors: { email: [message] }, request_id: 'R' });
    const { user } = renderWithApp({ route: '/sign-in' });

    await signIn(user);

    const email = screen.getByLabelText('Email');
    await waitFor(() => expect(email).toHaveAccessibleDescription(message));
    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(email).toHaveFocus();
  });

  test.each([['account_pending', 'An admin hasn’t approved your account yet.']])('a 403 %s shows an alert', async (code, message) => {
    answerSignIn(403, { message, code, request_id: 'R' });
    const { user } = renderWithApp({ route: '/sign-in' });

    await signIn(user);

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
  });

  test('a 429 shows Too many attempts, with when to try again', async () => {
    answerSignIn(
      429,
      {
        message: 'Too many attempts. Please wait and try again.',
        code: 'too_many_requests',
        request_id: 'R',
      },
      { 'Retry-After': '120' },
    );
    const { user } = renderWithApp({ route: '/sign-in' });

    await signIn(user);

    expect(await screen.findByRole('alert')).toHaveTextContent('Too many attempts. Try again in 2 minutes.');
  });

  test('an empty form says what’s missing, focuses the first field and sends nothing', async () => {
    const seen = answerSignIn(200, { data: anAccessToken(aMe('worker')) });
    const { user } = renderWithApp({ route: '/sign-in' });

    await user.click(await screen.findByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Enter your email address.')).toBeInTheDocument();
    expect(screen.getByText('Enter your password.')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('Email')).toHaveFocus());
    expect(seen.calls).toBe(0);
  });

  test('links to the forgotten password page', async () => {
    renderWithApp({ route: '/sign-in' });
    expect(await screen.findByRole('link', { name: 'Forgot your password?' })).toHaveAttribute(
      'href',
      '/forgot-password',
    );
  });
});

describe('SignInPage without a church (phase A)', () => {
  test('signs in with an email and a password alone', async () => {
    const seen = answerSignIn(200, { data: anAccessToken(aMe('worker')) });
    const { user } = renderWithApp({ route: '/sign-in' });

    await user.type(await screen.findByLabelText('Email'), 'ada@example.com');
    expect(screen.queryByRole('button', { name: /Church/ })).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('Password'), 'a long password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => expect(seen.body).toEqual({ email: 'ada@example.com', password: 'a long password' }));
  });
});
