import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { aMe, aNotification, aSignedInPerson, paginated } from '@/test/fixtures';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Phase Q (the owner, 2026-12-17): the Notifications page, where someone reads and manages what the bell holds.
const FIRST = { timeout: 10_000 };
const ADA = aNotification({ id: 'N1', created_at: '2026-12-17T07:00:00Z' });
const MESSAGE = aNotification({
  id: 'N2',
  type: 'message_received',
  group: 'messages',
  text: 'Bisi Ade sent you a message.',
  to: '/dashboard/inbox/C1',
  read_at: '2026-12-16T10:00:00Z',
  created_at: '2026-12-16T09:00:00Z',
});
const JOIN = aNotification({ id: 'N3', type: 'join_request', text: 'Tolu Ojo asked to join.', to: '/dashboard/join-requests', created_at: '2026-12-14T09:00:00Z' });

/** Serves the API's list, changed by what's done to it; `seen` is each change asked for. */
function serve(rows = [ADA, MESSAGE, JOIN]) {
  let kept = rows.map((row) => ({ ...row }));
  const seen = [];
  const change = (what, apply) =>
    http.post(`${API}/notifications/${what}`, async ({ request }) => {
      const body = await request.json().catch(() => ({}));
      seen.push([what, body?.ids]);
      kept = apply(kept, body?.ids ?? []);
      return new HttpResponse(null, { status: 204 });
    });
  server.use(
    http.get(`${API}/notifications/unread-count`, () => HttpResponse.json({ data: { count: kept.filter((row) => !row.read_at).length } })),
    http.get(`${API}/notifications`, ({ request }) => {
      const query = new URL(request.url).searchParams;
      const shown = kept.filter((row) => (query.get('state') === 'unread' ? !row.read_at : true)).filter((row) => !query.get('group') || row.group === query.get('group'));
      return HttpResponse.json(paginated(shown));
    }),
    change('read', (list, ids) => list.map((row) => (ids.includes(row.id) ? { ...row, read_at: '2026-12-17T09:00:00Z' } : row))),
    change('unread', (list, ids) => list.map((row) => (ids.includes(row.id) ? { ...row, read_at: null } : row))),
    change('delete', (list, ids) => list.filter((row) => !ids.includes(row.id))),
    change('read-all', (list) => list.map((row) => ({ ...row, read_at: row.read_at ?? '2026-12-17T09:00:00Z' }))),
    change('delete-read', (list) => list.filter((row) => !row.read_at)),
  );
  return seen;
}
const open = (route = '/dashboard/notifications', me = aMe('admin')) => renderWithApp({ route, session: aSession(), me });
const theLinks = async () => (await screen.findAllByRole('link', { name: /asked to join|sent you a message|yours to follow up/ }, FIRST)).map((link) => link.getAttribute('href'));

beforeEach(() => vi.useFakeTimers({ now: new Date('2026-12-17T09:30:00Z'), toFake: ['Date'] }));
afterEach(() => vi.useRealTimers());

describe('NotificationsPage', () => {
  test('lists them under the day they came, with the unread said in words', async () => {
    serve();
    open();

    expect(await screen.findByRole('heading', { level: 1, name: 'Notifications' }, FIRST)).toBeInTheDocument();
    expect(await theLinks()).toEqual([ADA.to, MESSAGE.to, JOIN.to]);
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual(['Today', 'Yesterday', 'Mon 14 Dec']);
    expect(screen.getByRole('link', { name: /yours to follow up/ })).toHaveAccessibleName(/Unread$/);
    expect(screen.getByRole('link', { name: /sent you a message/ })).not.toHaveAccessibleName(/Unread/);
    expect(screen.getByRole('tab', { name: 'Unread, 2 unread' })).toBeInTheDocument();
  });

  test('its tab and kind are in the address, and the bell leads to it', async () => {
    serve();
    const { user, router } = open('/dashboard/notifications?state=unread');
    expect(await theLinks()).toEqual([ADA.to, JOIN.to]);

    await user.click(screen.getByRole('tab', { name: 'All' }));
    await waitFor(async () => expect(await theLinks()).toHaveLength(3));
    await user.click(screen.getByRole('button', { name: /Kind/ }));
    await user.click(await screen.findByRole('option', { name: 'Messages' }));
    await waitFor(async () => expect(await theLinks()).toEqual([MESSAGE.to]));
    expect(router.state.location.search).toBe('?group=messages');

    await user.click(screen.getByRole('button', { name: 'Notifications, 2 unread' }));
    const bell = await screen.findByRole('dialog', { name: 'Notifications' });
    await user.click(within(bell).getByRole('link', { name: 'See all notifications' }));
    await waitFor(() => expect(router.state.location.search).toBe(''));
    expect(pathOf(router)).toBe('/dashboard/notifications');
  });

  test('opening one marks it read and goes to its page', async () => {
    const seen = serve();
    const { user, router } = open();
    await user.click(await screen.findByRole('link', { name: /asked to join/ }, FIRST));

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/join-requests'));
    expect(seen).toEqual([['read', ['N3']]]);
  });

  test('a row’s menu marks it read or unread', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Actions for “Bisi Ade sent you a message.”' }, FIRST));
    await user.click(await screen.findByRole('menuitem', { name: 'Mark as unread' }));
    await waitFor(() => expect(screen.getByRole('link', { name: /sent you a message/ })).toHaveAccessibleName(/Unread$/));
    expect(seen).toEqual([['unread', ['N2']]]);
    expect(await screen.findByRole('button', { name: 'Notifications, 3 unread' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Actions for “Bisi Ade sent you a message.”' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Mark as read' }));
    await waitFor(() => expect(seen).toHaveLength(2));
  });

  test('deletes the ticked ones after asking', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(await screen.findByRole('checkbox', { name: 'Select “Tolu Ojo asked to join.”' }, FIRST));
    await user.click(screen.getByRole('checkbox', { name: 'Select “Bisi Ade sent you a message.”' }));
    const bar = screen.getByRole('region', { name: 'Selected notifications' });
    expect(bar).toHaveTextContent('2 notifications selected');
    await user.click(within(bar).getByRole('button', { name: 'Delete' }));

    const dialog = await screen.findByRole('alertdialog', { name: 'Delete 2 notifications?' });
    expect(seen).toEqual([]);
    await user.click(within(dialog).getByRole('button', { name: 'Delete 2 notifications' }));

    expect(await screen.findByText('2 notifications deleted.')).toBeInTheDocument();
    expect(await theLinks()).toEqual([ADA.to]);
    expect(seen).toEqual([['delete', ['N2', 'N3']]]);
    expect(screen.queryByText(/ selected$/)).not.toBeInTheDocument();
  });

  test('marks the whole page read at once', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(await screen.findByRole('checkbox', { name: 'Select all on this page' }, FIRST));
    await user.click(within(screen.getByRole('region', { name: 'Selected notifications' })).getByRole('button', { name: 'Mark as read' }));
    await waitFor(() => expect(seen).toEqual([['read', ['N1', 'N2', 'N3']]]));
    expect(await screen.findByText('3 notifications marked as read.')).toBeInTheDocument();
  });

  test('marks all of them read, then has nothing left to mark', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Mark all as read' }, FIRST));
    expect(await screen.findByText('All marked as read.')).toBeInTheDocument();
    expect(seen).toEqual([['read-all', undefined]]);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Mark all as read' })).toBeDisabled());
  });

  test('deletes all that were read, after asking', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Delete read' }, FIRST));
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete every notification you’ve read?' });
    expect(dialog).toHaveTextContent('The unread ones stay.');
    await user.click(within(dialog).getByRole('button', { name: 'Delete them' }));

    await waitFor(async () => expect(await theLinks()).toEqual([ADA.to, JOIN.to]));
    expect(seen).toEqual([['delete-read', undefined]]);
  });

  test('keeps the dialog open and says why when a delete fails', async () => {
    serve();
    server.use(http.post(`${API}/notifications/delete`, () => HttpResponse.json({ message: 'That didn’t work.' }, { status: 500 })));
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Actions for “Tolu Ojo asked to join.”' }, FIRST));
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete this notification?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete it' }));

    expect(await screen.findByText('That didn’t work.')).toBeInTheDocument();
    expect(screen.getByRole('alertdialog', { name: 'Delete this notification?' })).toBeInTheDocument();
  });

  test('each tab says why it’s empty', async () => {
    serve([]);
    const { user } = open();
    expect(await screen.findByRole('heading', { name: 'No notifications yet' }, FIRST)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete read' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Unread' }));
    expect(await screen.findByRole('heading', { name: 'You’re all caught up' })).toBeInTheDocument();
  });

  test('while it loads, rows of the same shape; and a retry when it can’t', async () => {
    server.use(http.get(`${API}/notifications`, () => new Promise(() => {})));
    const { container, unmount } = open();
    await screen.findByRole('heading', { level: 1, name: 'Notifications' }, FIRST);
    expect(container.querySelectorAll('[data-skeleton-row]')).toHaveLength(6);
    unmount();

    server.use(http.get(`${API}/notifications`, () => HttpResponse.json({ message: 'Server error' }, { status: 500 })));
    open();
    expect(await screen.findByRole('button', { name: 'Try again' }, FIRST)).toBeInTheDocument();
  });

  test('someone who serves nowhere isn’t offered kinds they never get', async () => {
    serve();
    const { user } = open('/dashboard/notifications', aSignedInPerson('member'));

    await user.click(await screen.findByRole('button', { name: /Kind/ }, FIRST));
    expect((await screen.findAllByRole('option')).map((option) => option.textContent)).toEqual(['Every kind', 'Messages', 'Your account']);
  });

  test('is in the menu for everyone, and leads to what they choose to get', async () => {
    serve();
    open('/dashboard/notifications', aMe('worker'));

    expect(await screen.findByRole('link', { name: 'Choose what you get' }, FIRST)).toHaveAttribute('href', '/dashboard/profile#email-notifications');
    expect(screen.getByRole('link', { name: /^Notifications/ })).toHaveAttribute('href', '/dashboard/notifications');
  });
});
