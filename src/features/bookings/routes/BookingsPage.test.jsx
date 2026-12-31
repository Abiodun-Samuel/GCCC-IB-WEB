import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aBooking, aFollowUpLeader, aMe, paginated } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const KEMI = { id: 'P2', name: 'Kemi Bello', membership: 'first_timer' };
const WALE = { id: 'U1', name: 'Wale Bello' };
const BISI = { id: 'U2', name: 'Bisi Ade' };

/** Serves the church's bookings by tab, and keeps what was asked for. */
const serveBookings = (byWhen = {}) => {
  const seen = [];
  server.use(
    http.get(`${API}/bookings`, ({ request }) => {
      const url = new URL(request.url);
      const when = url.searchParams.get('filter[when]');
      seen.push(when);
      return HttpResponse.json(paginated(byWhen[when] ?? []));
    }),
  );
  return seen;
};
const open = (me = aFollowUpLeader()) =>
  renderWithApp({ route: '/dashboard/calls-and-visits', session: aSession(), me });

describe('BookingsPage (round 3A)', () => {
  test('lists the overdue bookings first, with the person, kind, when and who', async () => {
    serveBookings({
      overdue: [aBooking({ id: 'B1', person: KEMI, due_at: '2026-12-08T09:00:00Z', users: [WALE, BISI] })],
    });
    open();

    expect(await screen.findByRole('heading', { level: 1, name: 'Calls and visits' })).toBeInTheDocument();
    const table = await screen.findByRole('table', { name: 'Overdue calls and visits' });
    expect(within(table).getByRole('link', { name: 'Kemi Bello' })).toHaveAttribute('href', '/dashboard/first-timers/P2');
    expect(table).toHaveTextContent('Call');
    expect(table).toHaveTextContent('Tue 8 Dec, 10:00 am');
    expect(table).toHaveTextContent('Wale Bello and Bisi Ade');
  });

  test('the Today and Upcoming tabs load their own lists', async () => {
    const seen = serveBookings({ today: [aBooking({ id: 'B2', kind: 'visit', person: KEMI })] });
    const { user } = open();

    await user.click(await screen.findByRole('tab', { name: 'Today' }));
    const table = await screen.findByRole('table', { name: 'Today’s calls and visits' });
    expect(table).toHaveTextContent('Visit');

    await user.click(screen.getByRole('tab', { name: 'Coming up' }));
    expect(await screen.findByRole('heading', { name: 'Nothing coming up' })).toBeInTheDocument();
    expect(seen).toEqual(['overdue', 'today', 'upcoming']);
  });

  test('with nothing overdue, it says so', async () => {
    serveBookings();
    open();

    expect(await screen.findByRole('heading', { name: 'Nothing overdue' })).toBeInTheDocument();
  });

  test('while a tab loads, it shows the table’s own columns', async () => {
    server.use(http.get(`${API}/bookings`, () => new Promise(() => {})));
    open();

    await screen.findByRole('heading', { level: 1, name: 'Calls and visits' });
    // The placeholder is hidden from screen readers, so look past that.
    expect(
      (await screen.findAllByRole('columnheader', { hidden: true })).map((header) => header.textContent),
    ).toEqual(['Person', 'Kind', 'When', 'Who']);
  });

  test('is for the admin and Follow-up leaders only', async () => {
    const seen = serveBookings();
    open(aMe('worker'));

    expect(await screen.findByRole('heading', { level: 1 })).not.toHaveTextContent('Calls and visits');
    expect(seen).toEqual([]);
  });
});
