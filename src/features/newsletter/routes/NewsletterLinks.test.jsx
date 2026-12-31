import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Where the newsletter's emailed links go (ADR 0067): no sign-in, the token is the permission.
const NOT_FOUND = () => HttpResponse.json({ message: 'Not found.', code: 'not_found' }, { status: 404 });
const answer = (status) => HttpResponse.json({ data: { church_name: 'GCCC Ibadan', status } });

describe('confirming a sign-up', () => {
  const open = (search = '?token=abc%2B1') => renderWithApp({ route: `/newsletter/confirm${search}` });

  test('waits for their word, as a mail scanner opens links too, then subscribes them', async () => {
    const tokens = [];
    server.use(
      http.post(`${API}/public/newsletter/confirm`, async ({ request }) => {
        tokens.push((await request.json()).token);
        return answer('subscribed');
      }),
    );
    const { user } = open();

    expect(await screen.findByRole('heading', { name: 'Confirm your subscription' })).toBeInTheDocument();
    expect(tokens).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Yes, subscribe me' }));

    expect(await screen.findByRole('heading', { name: 'You’re subscribed' })).toBeInTheDocument();
    expect(screen.getByText('GCCC Ibadan’s next newsletter will come to your inbox.', { exact: false })).toBeInTheDocument();
    expect(screen.getByText('Using Gmail? If you find it under Promotions, move it to Primary, so you don’t miss the next one.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Visit our website' })).toHaveAttribute('href', '/');
    expect(tokens).toEqual(['abc+1']);
  });

  test('a link that ran out says so, and where to sign up again', async () => {
    server.use(http.post(`${API}/public/newsletter/confirm`, NOT_FOUND));
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: 'Yes, subscribe me' }));

    expect(await screen.findByRole('heading', { name: 'This link doesn’t work' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign up again' })).toHaveAttribute('href', '/#newsletter');
  });

  test('when the server can’t be reached, they can try again', async () => {
    server.use(http.post(`${API}/public/newsletter/confirm`, () => HttpResponse.json({ message: 'Down.', code: 'server_error' }, { status: 503 })));
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: 'Yes, subscribe me' }));

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Yes, subscribe me' })).toBeEnabled();
  });

  test('with no token, it doesn’t offer to', async () => {
    open('');
    expect(await screen.findByRole('heading', { name: 'This link doesn’t work' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Yes, subscribe me' })).not.toBeInTheDocument();
  });
});

describe('unsubscribing', () => {
  const serve = (status = 'subscribed') => {
    const seen = { asked: null, left: null };
    server.use(
      http.get(`${API}/public/newsletter/unsubscribe`, ({ request }) => {
        seen.asked = new URL(request.url).searchParams.get('token');
        return answer(status);
      }),
      http.post(`${API}/public/newsletter/unsubscribe`, ({ request }) => {
        seen.left = new URL(request.url).searchParams.get('token');
        return answer('unsubscribed');
      }),
    );
    return seen;
  };
  const open = (search = '?token=abc%2B1') => renderWithApp({ route: `/newsletter/unsubscribe${search}` });

  test('asks first, then stops the newsletter only', async () => {
    const seen = serve();
    const { user } = open();

    expect(await screen.findByRole('heading', { name: 'Unsubscribe from GCCC Ibadan’s newsletter?' })).toBeInTheDocument();
    expect(screen.getByText('Only the newsletter stops. Other emails from the church carry on.')).toBeInTheDocument();
    expect(seen).toEqual({ asked: 'abc+1', left: null });
    await user.click(screen.getByRole('button', { name: 'Unsubscribe' }));

    await waitFor(() => expect(seen.left).toBe('abc+1'));
    expect(await screen.findByRole('heading', { name: 'You’re unsubscribed' })).toBeInTheDocument();
    expect(screen.getByText('GCCC Ibadan won’t send you the newsletter any more.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign up again' })).toHaveAttribute('href', '/#newsletter');
  });

  test('says it’s done when they already left', async () => {
    serve('unsubscribed');
    open();
    expect(await screen.findByRole('heading', { name: 'You’re unsubscribed' })).toBeInTheDocument();
  });

  test('a link that isn’t ours says it doesn’t work', async () => {
    server.use(http.get(`${API}/public/newsletter/unsubscribe`, NOT_FOUND));
    open();
    expect(await screen.findByRole('heading', { name: 'This link doesn’t work' })).toBeInTheDocument();
  });

  test('with no token, it says so without asking the server', async () => {
    const seen = serve();
    open('');
    expect(await screen.findByRole('heading', { name: 'This link doesn’t work' })).toBeInTheDocument();
    expect(seen.asked).toBeNull();
  });
});
