import { render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { saveSession, SESSION_KEY } from '@/lib/api/token';
import { aMe } from '@/test/fixtures';
import { aSession } from '@/test/render';
import { API, server } from '@/test/server';
import { createQueryClient, Providers } from '@/app/providers';
import { useSession } from './SessionProvider';

function Probe() {
  const session = useSession();
  const who = session.status === 'staff' ? `:${session.me.account.name}` : '';
  const why = session.reason ? `:${session.reason}` : '';
  return <p data-testid="session">{`${session.status}${who}${why}`}</p>;
}

const renderProbe = () => {
  const queryClient = createQueryClient({ retry: false });
  render(
    <Providers queryClient={queryClient}>
      <Probe />
    </Providers>,
  );
  return queryClient;
};

describe('the session', () => {
  test('with no stored session, it is signed out', () => {
    renderProbe();
    expect(screen.getByTestId('session')).toHaveTextContent('signed-out');
  });

  test('a stored staff session loads /me', async () => {
    saveSession(aSession());
    server.use(http.get(`${API}/me`, () => HttpResponse.json({ data: aMe('worker') })));
    renderProbe();

    expect(screen.getByTestId('session')).toHaveTextContent('loading');
    await waitFor(() => expect(screen.getByTestId('session')).toHaveTextContent('staff:Ada Obi'));
  });

  test('a 401 mid-session signs out with reason expired', async () => {
    saveSession(aSession());
    server.use(http.get(`${API}/me`, () => HttpResponse.json({ data: aMe('worker') })));
    const queryClient = renderProbe();
    await waitFor(() => expect(screen.getByTestId('session')).toHaveTextContent('staff'));

    server.use(
      http.get(`${API}/me`, () =>
        HttpResponse.json({ message: 'Sign in.', code: 'unauthenticated', request_id: 'R' }, { status: 401 }),
      ),
    );
    await queryClient.invalidateQueries({ queryKey: ['me'] });

    await waitFor(() => expect(screen.getByTestId('session')).toHaveTextContent('signed-out:expired'));
  });

  test('another tab signing out signs this tab out', async () => {
    saveSession(aSession());
    server.use(http.get(`${API}/me`, () => HttpResponse.json({ data: aMe('worker') })));
    renderProbe();
    await waitFor(() => expect(screen.getByTestId('session')).toHaveTextContent('staff'));

    window.localStorage.removeItem(SESSION_KEY);
    window.dispatchEvent(new StorageEvent('storage', { key: SESSION_KEY, newValue: null }));

    await waitFor(() => expect(screen.getByTestId('session')).toHaveTextContent('signed-out:signed-out'));
  });
});
