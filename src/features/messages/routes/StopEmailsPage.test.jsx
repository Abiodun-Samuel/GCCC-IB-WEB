import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

/** Serves the link's details; records the stop. */
function serve({ stopped = false, status = 200 } = {}) {
  const seen = { token: null, stopped: null };
  server.use(
    http.get(`${API}/public/email-preferences`, ({ request }) => {
      seen.token = new URL(request.url).searchParams.get('token');
      return status === 200
        ? HttpResponse.json({ data: { church_name: 'GCCC Ojodu', stopped } })
        : HttpResponse.json({ message: 'Not found.', code: 'not_found' }, { status });
    }),
    http.post(`${API}/public/email-preferences/stop`, ({ request }) => {
      seen.stopped = new URL(request.url).searchParams.get('token');
      return HttpResponse.json({ data: { church_name: 'GCCC Ojodu', stopped: true } });
    }),
  );
  return seen;
}

const open = (search = '?token=abc%2B1') => renderWithApp({ route: `/emails/stop${search}` });

describe('StopEmailsPage', () => {
  test('asks first, then stops the emails and says it’s done', async () => {
    const seen = serve();
    const { user } = open();

    expect(await screen.findByRole('heading', { name: 'Stop emails from GCCC Ojodu?' })).toBeInTheDocument();
    expect(seen.token).toBe('abc+1');
    await user.click(screen.getByRole('button', { name: 'Stop these emails' }));

    await waitFor(() => expect(seen.stopped).toBe('abc+1'));
    expect(await screen.findByRole('heading', { name: 'Done' })).toBeInTheDocument();
    expect(screen.getByText('GCCC Ojodu won’t send you any more emails.')).toBeInTheDocument();
  });

  test('says it’s done when they already stopped them', async () => {
    serve({ stopped: true });
    open();

    expect(await screen.findByRole('heading', { name: 'Done' })).toBeInTheDocument();
  });

  test('a link that isn’t ours, or no link at all, says it doesn’t work', async () => {
    serve({ status: 404 });
    open();
    expect(await screen.findByRole('heading', { name: 'This link doesn’t work' })).toBeInTheDocument();
  });

  test('with no token in the link, it says it doesn’t work without asking the server', async () => {
    const seen = serve();
    open('');

    expect(await screen.findByRole('heading', { name: 'This link doesn’t work' })).toBeInTheDocument();
    expect(seen.token).toBeNull();
  });
});
