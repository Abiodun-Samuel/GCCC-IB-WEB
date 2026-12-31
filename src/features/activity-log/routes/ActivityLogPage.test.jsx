import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, anAuditEntry, paginated } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Who did what and when, for super admins (phase P).
const FIRST = { timeout: 10_000 };
const SUPER_ADMIN = { session: aSession(), me: aMe('super_admin') };
const ROUTE = '/dashboard/activity-log';

const DOWNLOAD = anAuditEntry({
  id: '01JAUDIT000000000000000002',
  group: 'downloads',
  who: 'A deleted account',
  text: 'Downloaded the members report as a PDF: 1 row',
  ip: null,
});

/** Answers the list with these rows, keeping each address asked for. */
const listing = (rows = [anAuditEntry(), DOWNLOAD], meta = {}) => {
  const asked = [];
  server.use(
    http.get(`${API}/audit-events`, ({ request }) => {
      asked.push(Object.fromEntries(new URL(request.url).searchParams));
      const page = paginated(rows);
      return HttpResponse.json({ ...page, meta: { ...page.meta, ...meta } });
    }),
  );
  return asked;
};

describe('ActivityLogPage', () => {
  test('lists who did what, its kind, when by the church’s clock, and from which address', async () => {
    listing();
    renderWithApp({ route: ROUTE, ...SUPER_ADMIN });

    const table = await screen.findByRole('table', { name: 'Activity log' }, FIRST);
    const [made, downloaded] = within(table).getAllByRole('row').slice(1);
    expect(within(made).getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
      'Root AdminAccounts and units',
      'Made Ada Obi an admin (was a member)',
      '15 Dec 2026, 11:00 am',
      '203.0.113.9',
    ]);
    expect(within(downloaded).getByText('A deleted account')).toBeInTheDocument();
    expect(within(downloaded).getByText('Downloads')).toBeInTheDocument();
    expect(within(downloaded).getByText('None kept')).toBeInTheDocument();
  });

  test('a kind narrows the list and stays in the address', async () => {
    const asked = listing();
    const { user, router } = renderWithApp({ route: ROUTE, ...SUPER_ADMIN });
    await screen.findByRole('table', { name: 'Activity log' }, FIRST);
    expect(asked[0]).toEqual({ page: '1' });

    await user.click(screen.getByRole('button', { name: /Kind/ }));
    await user.click(await screen.findByRole('option', { name: 'Signing in and passwords' }));

    await waitFor(() => expect(asked.at(-1)).toEqual({ 'filter[group]': 'sign_in', page: '1' }));
    expect(router.state.location.search).toBe('?kind=sign_in');
  });

  test('days and page come from the address, and nonsense there is ignored', async () => {
    const asked = listing();
    renderWithApp({ route: `${ROUTE}?from=2026-12-01&to=2026-12-15&page=2&kind=secrets`, ...SUPER_ADMIN });

    await screen.findByRole('table', { name: 'Activity log' }, FIRST);
    expect(asked[0]).toEqual({ 'filter[from]': '2026-12-01', 'filter[to]': '2026-12-15', page: '2' });
  });

  test('pages through a long log, and a new filter starts again from the first page', async () => {
    const asked = listing(undefined, { current_page: 1, last_page: 3 });
    const { user, router } = renderWithApp({ route: ROUTE, ...SUPER_ADMIN });
    await screen.findByRole('table', { name: 'Activity log' }, FIRST);

    await user.click(screen.getByRole('button', { name: 'Next page' }));
    await waitFor(() => expect(asked.at(-1)).toEqual({ page: '2' }));
    expect(router.state.location.search).toBe('?page=2');

    await user.click(screen.getByRole('button', { name: /Kind/ }));
    await user.click(await screen.findByRole('option', { name: 'Downloads' }));
    await waitFor(() => expect(asked.at(-1)).toEqual({ 'filter[group]': 'downloads', page: '1' }));
  });

  test('says when nothing matches', async () => {
    listing([]);
    renderWithApp({ route: `${ROUTE}?kind=events`, ...SUPER_ADMIN });

    expect(await screen.findByRole('heading', { name: 'Nothing recorded' }, FIRST)).toBeInTheDocument();
    expect(screen.getByRole('search', { name: 'Narrow the log' })).toBeInTheDocument();
  });

  test('offers another try when it can’t load', async () => {
    server.use(http.get(`${API}/audit-events`, () => HttpResponse.json({ message: 'No', code: 'bad_request' }, { status: 400 })));
    const { user } = renderWithApp({ route: ROUTE, ...SUPER_ADMIN });

    const retry = await screen.findByRole('button', { name: 'Try again' }, FIRST);
    listing();
    await user.click(retry);

    expect(await screen.findByRole('table', { name: 'Activity log' }, FIRST)).toBeInTheDocument();
  });

  test('while it loads, the table’s own columns stand in', async () => {
    server.use(http.get(`${API}/audit-events`, () => new Promise(() => {})));
    renderWithApp({ route: ROUTE, ...SUPER_ADMIN });

    const loading = await screen.findByTestId('table-skeleton', {}, FIRST);
    expect(within(loading).getAllByRole('columnheader', { hidden: true }).map((cell) => cell.textContent)).toEqual([
      'Who',
      'What they did',
      'When',
      'IP address',
    ]);
    expect(screen.getByRole('search', { name: 'Narrow the log' })).toBeInTheDocument();
  });

  test('an admin is told they have no access, and nothing is asked for', async () => {
    const asked = listing();
    renderWithApp({ route: ROUTE, session: aSession(), me: aMe('admin') });

    expect(await screen.findByRole('heading', { name: 'You don’t have access to this page' }, FIRST)).toBeInTheDocument();
    expect(asked).toEqual([]);
  });
});
