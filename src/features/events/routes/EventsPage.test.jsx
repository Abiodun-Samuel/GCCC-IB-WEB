import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, anEventCard, paginated } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Events in the dashboard (owner, 2026-12-11, items 12 and 13).
const FIRST = { timeout: 10_000 };

const listing = (rows = [anEventCard(), anEventCard({ id: '01JEVENT000000000000000002', title: 'Prayer Walk', timing: 'ongoing', venue: null, registered: true })]) => {
  const asked = [];
  server.use(
    http.get(`${API}/events`, ({ request }) => {
      asked.push(Object.fromEntries(new URL(request.url).searchParams));
      return HttpResponse.json(paginated(rows));
    }),
  );
  return asked;
};

describe('EventsPage', () => {
  test('shows each event as a card: its title (opening it), when, where and its badges', async () => {
    const asked = listing();
    renderWithApp({ route: '/dashboard/events', session: aSession(), me: aMe('worker') });

    const list = await screen.findByRole('list', { name: 'Events' }, FIRST);
    const [carol, walk] = within(list).getAllByRole('listitem');
    expect(within(carol).getByRole('link', { name: 'Carol Night' })).toHaveAttribute('href', '/dashboard/events/01JEVENT000000000000000001');
    expect(within(carol).getByText('Sun 20 Dec 2026, 6:00 pm to 9:00 pm')).toBeInTheDocument();
    expect(within(carol).getByText('The church hall')).toBeInTheDocument();
    expect(within(carol).getByText('Upcoming')).toBeInTheDocument();
    expect(within(walk).getByText('On now')).toBeInTheDocument();
    expect(within(walk).getByText('Registered')).toBeInTheDocument();
    expect(asked[0]).toMatchObject({ when: 'current', page: '1' });
    expect(screen.queryByRole('link', { name: 'New event' })).not.toBeInTheDocument();
  });

  test('filters by when and searches titles, in the address', async () => {
    const asked = listing();
    const { user, router } = renderWithApp({ route: '/dashboard/events', session: aSession(), me: aMe('worker') });
    await screen.findByRole('list', { name: 'Events' }, FIRST);

    await user.type(screen.getByRole('searchbox', { name: 'Search events' }), 'carol');
    await user.click(screen.getByRole('button', { name: 'Search', exact: true }));

    await waitFor(() => expect(asked.at(-1)).toMatchObject({ search: 'carol' }));
    expect(router.state.location.search).toContain('search=carol');
  });

  test('admins make new events here, and see drafts as drafts', async () => {
    listing([anEventCard({ published: false })]);
    renderWithApp({ route: '/dashboard/events', session: aSession(), me: aMe('admin') });

    expect(await screen.findByText('Draft', {}, FIRST)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'New event' })[0]).toHaveAttribute('href', '/dashboard/events/new');
    expect(screen.getByRole('button', { name: /Status/ })).toBeInTheDocument();
  });

  test('says when nothing is coming up', async () => {
    listing([]);
    renderWithApp({ route: '/dashboard/events', session: aSession(), me: aMe('worker') });

    expect(await screen.findByRole('heading', { name: 'Nothing coming up' }, FIRST)).toBeInTheDocument();
  });

  test('while it loads, cards stand in for the cards', async () => {
    server.use(http.get(`${API}/events`, () => new Promise(() => {})));
    renderWithApp({ route: '/dashboard/events', session: aSession(), me: aMe('worker') });

    await screen.findByRole('heading', { level: 1, name: 'Events' }, FIRST);
    expect(document.querySelectorAll('[aria-hidden="true"].relative.flex.flex-col.overflow-hidden')).toHaveLength(6);
  });
});
