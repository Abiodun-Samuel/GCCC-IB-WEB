import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

/** The same words for every address (round C2, spec 18.9): the email says what applies. */
const sent = (email) =>
  `We’ve sent an email to ${email} with what to do next. It can take a few minutes to arrive, so check your spam folder too.`;

const answerForgot = (status, body, headers) => {
  const seen = { body: null, calls: 0 };
  server.use(
    http.post(`${API}/auth/password/forgot`, async ({ request }) => {
      seen.calls += 1;
      seen.body = await request.json();
      return HttpResponse.json(body, { status, headers });
    }),
  );
  return seen;
};

async function send(user, email = 'ada@example.com') {
  await user.type(await screen.findByLabelText('Email'), email);
  await user.click(screen.getByRole('button', { name: 'Email me' }));
}

describe('ForgotPasswordPage', () => {
  test('says what happens next', async () => {
    renderWithApp({ route: '/forgot-password' });
    expect(await screen.findByRole('heading', { level: 1, name: 'Forgot your password?' })).toBeInTheDocument();
    expect(screen.getByText('Enter your email and we’ll email you what to do next.')).toBeInTheDocument();
  });

  test('always shows the same message once sent, whether or not the account exists', async () => {
    const seen = answerForgot(202, { data: { message: 'If an account matches, a link is on its way.' } });
    const { user } = renderWithApp({ route: '/forgot-password' });

    await send(user);

    expect(await screen.findByText(sent('ada@example.com'))).toBeInTheDocument();
    expect(seen.body).toEqual({ email: 'ada@example.com' });
    expect(screen.queryByLabelText('Email')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to sign in' })).toHaveAttribute('href', '/sign-in');
  });

  test('a 422 shows under its field', async () => {
    const message = 'We can’t send email to that address. Check it and try again.';
    answerForgot(422, { message, code: 'validation_failed', errors: { email: [message] }, request_id: 'R' });
    const { user } = renderWithApp({ route: '/forgot-password' });

    await send(user);

    await waitFor(() => expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(message));
  });

  test('a 429 says when to try again', async () => {
    answerForgot(
      429,
      { message: 'Too many attempts.', code: 'too_many_requests', request_id: 'R' },
      { 'Retry-After': '600' },
    );
    const { user } = renderWithApp({ route: '/forgot-password' });

    await send(user);

    expect(await screen.findByRole('alert')).toHaveTextContent('Too many attempts. Try again in 10 minutes.');
  });

  test('an empty form says what’s missing and sends nothing', async () => {
    const seen = answerForgot(202, { data: { message: 'x' } });
    const { user } = renderWithApp({ route: '/forgot-password' });

    await user.click(await screen.findByRole('button', { name: 'Email me' }));

    expect(await screen.findByText('Enter your email address.')).toBeInTheDocument();
    expect(seen.calls).toBe(0);
  });
});
