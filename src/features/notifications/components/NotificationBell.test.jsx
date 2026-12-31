import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, aNotification, paginated } from '@/test/fixtures';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const ASSIGNED = aNotification({ id: 'N1' });
const JOIN = aNotification({
  id: 'N2',
  type: 'join_request',
  text: 'Tolu Ojo asked to join.',
  to: '/dashboard/join-requests',
  created_at: '2026-11-30T09:00:00Z',
});
const READ = aNotification({
  id: 'N3',
  type: 'birthdays_this_week',
  text: '3 birthdays this week.',
  to: '/dashboard',
  read_at: '2026-11-30T10:00:00Z',
  created_at: '2026-11-30T08:00:00Z',
});

/** Serves the bell: the list and an unread count that follows what was marked read. */
const serveBell = (notifications = [ASSIGNED, JOIN, READ]) => {
  const read = new Set(notifications.filter((item) => item.read_at).map((item) => item.id));
  const seen = { read: [], readAll: 0 };
  server.use(
    http.get(`${API}/notifications/unread-count`, () =>
      HttpResponse.json({ data: { count: notifications.filter((item) => !read.has(item.id)).length } }),
    ),
    http.get(`${API}/notifications`, () =>
      HttpResponse.json(
        paginated(
          notifications.map((item) => ({
            ...item,
            read_at: read.has(item.id) ? (item.read_at ?? 'now') : null,
          })),
        ),
      ),
    ),
    http.post(`${API}/notifications/read`, async ({ request }) => {
      const { ids } = await request.json();
      seen.read.push(...ids);
      ids.forEach((id) => read.add(id));
      return new HttpResponse(null, { status: 204 });
    }),
    http.post(`${API}/notifications/read-all`, () => {
      seen.readAll += 1;
      notifications.forEach((item) => read.add(item.id));
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return seen;
};
const openHome = (me = aMe('admin')) => renderWithApp({ route: '/dashboard', session: aSession(), me });

describe('NotificationBell (round 3A)', () => {
  test('the bell shows the unread count and lists notifications', async () => {
    serveBell();
    const { user } = openHome();

    // This file's first page: its lazy route loads too, which takes a while with every file running.
    const bell = await screen.findByRole('button', { name: 'Notifications, 2 unread' }, { timeout: 10_000 });
    await user.click(bell);

    const dialog = await screen.findByRole('dialog', { name: 'Notifications' });
    const links = await within(dialog).findAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/dashboard/first-timers/01JPERSON00000000000000000',
      '/dashboard/join-requests',
      '/dashboard',
      // The rest, and managing them (phase Q).
      '/dashboard/notifications',
    ]);
    // Unread ones say so in words, not only with the dot.
    expect(links[0]).toHaveAccessibleName(/^Ada Okafor is now yours to follow up\..*Unread$/);
    expect(links[1]).toHaveAccessibleName(/^Tolu Ojo asked to join\..*Unread$/);
    expect(links[2]).toHaveAccessibleName(/^3 birthdays this week\./);
    expect(links[2]).not.toHaveAccessibleName(/Unread/);
  });

  test('opening one marks it read and goes to its page', async () => {
    const seen = serveBell();
    const { user, router } = openHome();

    await user.click(await screen.findByRole('button', { name: 'Notifications, 2 unread' }));
    await user.click(await screen.findByRole('link', { name: /^Tolu Ojo asked to join\./ }));

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/join-requests'));
    expect(screen.queryByRole('dialog', { name: 'Notifications' })).not.toBeInTheDocument();
    await waitFor(() => expect(seen.read).toEqual(['N2']));
    expect(await screen.findByRole('button', { name: 'Notifications, 1 unread' })).toBeInTheDocument();
  });

  test('Mark all as read clears the count', async () => {
    const seen = serveBell();
    const { user } = openHome();

    await user.click(await screen.findByRole('button', { name: 'Notifications, 2 unread' }));
    const dialog = await screen.findByRole('dialog', { name: 'Notifications' });
    await user.click(await within(dialog).findByRole('button', { name: 'Mark all as read' }));

    // The bell stays open (the page behind it is hidden from assistive technology meanwhile).
    expect(await screen.findByRole('button', { name: 'Notifications', hidden: true })).toBeInTheDocument();
    expect(seen.readAll).toBe(1);
    await waitFor(() => expect(within(dialog).queryByText('Unread')).not.toBeInTheDocument());
    expect(within(dialog).queryByRole('button', { name: 'Mark all as read' })).not.toBeInTheDocument();
  });

  test('with nothing yet, it says so', async () => {
    serveBell([]);
    const { user } = openHome(aMe('worker'));

    await user.click(await screen.findByRole('button', { name: 'Notifications' }));
    const dialog = await screen.findByRole('dialog', { name: 'Notifications' });
    expect(await within(dialog).findByText('No notifications yet.')).toBeInTheDocument();
  });

  test('while the list loads, it shows rows shaped like notifications', async () => {
    serveBell();
    server.use(http.get(`${API}/notifications`, () => new Promise(() => {})));
    const { user } = openHome();

    await user.click(await screen.findByRole('button', { name: 'Notifications, 2 unread' }));
    const dialog = await screen.findByRole('dialog', { name: 'Notifications' });
    expect(dialog.querySelectorAll('[data-skeleton-notification]')).toHaveLength(3);
    expect(dialog.querySelectorAll('[data-skeleton-notification] [data-skeleton-dot]')).toHaveLength(3);
  });

  test('a super admin has the bell like everyone (phase A)', async () => {
    renderWithApp({ route: '/dashboard', session: aSession(), me: aMe('super_admin') });

    expect(await screen.findByRole('button', { name: /^Notifications/ })).toBeInTheDocument();
  });
});
