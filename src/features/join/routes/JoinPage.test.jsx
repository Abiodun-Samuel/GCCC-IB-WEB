import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const TOKEN = 'j'.repeat(40);
// Phase A: the join link is the token alone.
const ROUTE = `/join/${TOKEN}`;
const THANKS = 'Thanks, Ada. An admin will look at your request, and we’ll email you when you can sign in.';

const serveJoinLink = (church = { name: 'GCCC Ojodu', country_code: 'NG' }) =>
  server.use(http.get(`${API}/join/${TOKEN}`, () => HttpResponse.json({ data: { church } })));

const answerJoin = (status, body) => {
  const seen = { body: null, calls: 0 };
  server.use(
    http.post(`${API}/join/${TOKEN}`, async ({ request }) => {
      seen.calls += 1;
      seen.body = await request.json();
      return HttpResponse.json(body, { status });
    }),
  );
  return seen;
};

async function fillAndSend(user, { phone = '0803 123 4567' } = {}) {
  await user.type(await screen.findByLabelText('First name'), 'Ada');
  await user.type(screen.getByLabelText('Last name'), 'Obi');
  await user.type(screen.getByLabelText('Email'), 'ada@example.com');
  await user.type(screen.getByLabelText('Phone'), phone);
  await user.click(screen.getByRole('radio', { name: 'Female' }));
  await user.type(screen.getByLabelText('Password'), 'joining-secret-123');
  await user.type(screen.getByLabelText('Type it again'), 'joining-secret-123');
  await user.click(screen.getByRole('button', { name: 'Ask to join' }));
}

describe('JoinPage', () => {
  test('names the church', async () => {
    serveJoinLink();
    renderWithApp({ route: ROUTE });

    expect(await screen.findByRole('heading', { level: 1, name: 'Join GCCC Ojodu' })).toBeInTheDocument();
    expect(screen.getByText('Ask to join the follow-up team. Your church admin approves each request.')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'How we use your details (opens in a new tab)' })).toHaveAttribute('target', '_blank');
  });

  test('a 404 says the link isn’t valid', async () => {
    server.use(
      http.get(`${API}/join/${TOKEN}`, () =>
        HttpResponse.json({ message: 'Not found.', code: 'not_found', request_id: 'R' }, { status: 404 }),
      ),
    );
    renderWithApp({ route: ROUTE });

    expect(
      await screen.findByText('This join link isn’t valid. Ask your church for a new one.'),
    ).toBeInTheDocument();
  });

  test('success sends everything, with the phone in international form, and says what happens next', async () => {
    serveJoinLink();
    const seen = answerJoin(201, { data: { status: 'waiting_for_approval' } });
    const { user } = renderWithApp({ route: ROUTE });

    await fillAndSend(user);

    expect(await screen.findByText(THANKS)).toBeInTheDocument();
    expect(seen.body).toEqual({
      first_name: 'Ada',
      last_name: 'Obi',
      email: 'ada@example.com',
      phone: '+2348031234567',
      gender: 'female',
      password: 'joining-secret-123',
      password_confirmation: 'joining-secret-123',
    });
  });

  test('checks the phone against the church’s country', async () => {
    serveJoinLink({ name: 'GCCC London', country_code: 'GB' });
    const seen = answerJoin(201, { data: { status: 'waiting_for_approval' } });
    const { user } = renderWithApp({ route: ROUTE });

    await fillAndSend(user, { phone: '0803 123 4567' });

    expect(
      await screen.findByText(
        'Enter a valid United Kingdom phone number, or start with + and the country code.',
      ),
    ).toBeInTheDocument();
    expect(seen.calls).toBe(0);

    const phone = screen.getByLabelText('Phone');
    await user.clear(phone);
    await user.type(phone, '07911 123456');
    await user.click(screen.getByRole('button', { name: 'Ask to join' }));

    expect(await screen.findByText(THANKS)).toBeInTheDocument();
    expect(seen.body.phone).toBe('+447911123456');
  });

  test('server 422s appear under their fields', async () => {
    serveJoinLink();
    const message = 'This password has appeared in a data leak. Choose a different one.';
    answerJoin(422, { message, code: 'validation_failed', errors: { password: [message] }, request_id: 'R' });
    const { user } = renderWithApp({ route: ROUTE });

    await fillAndSend(user);

    await waitFor(() =>
      expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(expect.stringContaining(message)),
    );
  });

  test('an empty form says what’s missing', async () => {
    serveJoinLink();
    const seen = answerJoin(201, { data: { status: 'waiting_for_approval' } });
    const { user } = renderWithApp({ route: ROUTE });

    await user.click(await screen.findByRole('button', { name: 'Ask to join' }));

    expect(await screen.findByText('Enter your first name.')).toBeInTheDocument();
    expect(screen.getByText('Enter your last name.')).toBeInTheDocument();
    expect(screen.getByText('Enter your email address.')).toBeInTheDocument();
    expect(screen.getByText('Enter your phone number.')).toBeInTheDocument();
    expect(screen.getByText('Choose one.')).toBeInTheDocument();
    expect(screen.getByText('Use at least 12 characters.')).toBeInTheDocument();
    expect(seen.calls).toBe(0);
  });
});
