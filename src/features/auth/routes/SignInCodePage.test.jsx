import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, test } from 'vitest';
import { readSession } from '@/lib/api/token';
import { clearPendingSignIn, holdPendingSignIn } from '../utils/pendingSignIn';
import { aMe, anAccessToken } from '@/test/fixtures';
import { pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const CHALLENGE = {
  challenge_id: '01JCHALLENGE00000000000000',
  expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
};
const EXPIRED = 'This sign-in has expired. Start again to get a new code.';

/** Arrive at the code step the way the app does: step 1 holds the challenge in memory. */
const atCodeStep = ({ challenge = CHALLENGE, email = 'kemi@example.com' } = {}) => {
  holdPendingSignIn({ kind: 'staff', challenge, email });
  return '/sign-in/code';
};

/** Answers POST /auth/sign-in/verify and records what was sent. */
const answerVerify = (status, body) => {
  const seen = { body: null, calls: 0 };
  server.use(
    http.post(`${API}/auth/sign-in/verify`, async ({ request }) => {
      seen.calls += 1;
      seen.body = await request.json();
      return HttpResponse.json(body, { status });
    }),
  );
  return seen;
};

async function enterCode(user, code = '123456') {
  await user.type(await screen.findByLabelText('6-digit code'), code);
  await user.click(screen.getByRole('button', { name: 'Continue' }));
}

describe('SignInCodePage', () => {
  afterEach(() => clearPendingSignIn());

  test('a reload goes back to step 1, even though the browser restores the page’s state', async () => {
    // After a reload, history.state comes back but nothing is held in memory.
    const { router } = renderWithApp({
      route: { pathname: '/sign-in/code', state: { challenge: CHALLENGE, email: 'kemi@example.com' } },
    });

    await waitFor(() => expect(pathOf(router)).toBe('/sign-in'));
  });

  test('a reload without a challenge goes back to /sign-in', async () => {
    const { router } = renderWithApp({ route: '/sign-in/code' });
    await waitFor(() => expect(pathOf(router)).toBe('/sign-in'));
  });

  test('the input is set up for one-time codes', async () => {
    renderWithApp({ route: atCodeStep() });

    const input = await screen.findByLabelText('6-digit code');
    expect(input).toHaveAttribute('inputmode', 'numeric');
    expect(input).toHaveAttribute('autocomplete', 'one-time-code');
    expect(input).toHaveAttribute('maxlength', '6');
  });

  test('a correct code goes to /dashboard', async () => {
    const seen = answerVerify(200, { data: anAccessToken(aMe('admin')) });
    const { router, user } = renderWithApp({ route: atCodeStep() });
    expect(await screen.findByText(/Enter the 6-digit code we sent to kemi@example.com/)).toBeInTheDocument();

    await enterCode(user);

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard'));
    expect(seen.body).toEqual({ challenge_id: CHALLENGE.challenge_id, code: '123456' });
    expect(readSession()).toMatchObject({ kind: 'staff' });
  });

  test('invalid_code shows inline', async () => {
    const message = 'That code isn’t right. Check the email and try again.';
    answerVerify(422, { message, code: 'invalid_code', request_id: 'R' });
    const { user } = renderWithApp({ route: atCodeStep() });

    await enterCode(user);

    const input = screen.getByLabelText('6-digit code');
    await waitFor(() => expect(input).toHaveAccessibleDescription(message));
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });

  test('challenge_expired goes back to /sign-in with that message', async () => {
    answerVerify(422, { message: EXPIRED, code: 'challenge_expired', request_id: 'R' });
    const { router, user } = renderWithApp({ route: atCodeStep() });

    await enterCode(user);

    await waitFor(() => expect(pathOf(router)).toBe('/sign-in'));
    expect(await screen.findByText(EXPIRED)).toBeInTheDocument();
  });

  test('a challenge that has already run out goes back before anything is typed', async () => {
    const expired = { ...CHALLENGE, expires_at: new Date(Date.now() - 1000).toISOString() };
    const { router } = renderWithApp({
      route: atCodeStep({ challenge: expired, email: 'kemi@example.com' }),
    });

    await waitFor(() => expect(pathOf(router)).toBe('/sign-in'));
    expect(await screen.findByText(EXPIRED)).toBeInTheDocument();
  });

  test('a code that isn’t 6 digits is caught before sending', async () => {
    const seen = answerVerify(200, { data: anAccessToken(aMe('admin')) });
    const { user } = renderWithApp({ route: atCodeStep() });

    await enterCode(user, '12a');

    expect(await screen.findByText('Enter the 6-digit code from the email.')).toBeInTheDocument();
    expect(seen.calls).toBe(0);
  });

  test('Start again goes back to sign-in', async () => {
    renderWithApp({ route: atCodeStep() });
    expect(await screen.findByRole('link', { name: 'Start again' })).toHaveAttribute('href', '/sign-in');
  });
});
