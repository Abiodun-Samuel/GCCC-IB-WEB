import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aBooking, aMe, anUsher } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const ADA = { id: 'P1', name: 'Ada Okafor', membership: 'first_timer' };
// A member's page is under Members (phase O).
const KEMI = { id: 'P2', name: 'Kemi Bello', membership: 'member' };
const TOLU = { id: 'P3', name: 'Tolu Ojo', membership: 'first_timer' };

/** Serves the Today list (Thu 10 Dec in Lagos), and counts the requests for it. */
const serveToday = (lists = {}) => {
  const seen = { requests: 0 };
  server.use(
    http.get(`${API}/me/today`, () => {
      seen.requests += 1;
      return HttpResponse.json({
        data: { date: '2026-12-10', overdue: [], today: [], tomorrow_visits: [], to_send: [], ...lists },
      });
    }),
  );
  return seen;
};
const openHome = (me = aMe('worker')) => renderWithApp({ route: '/dashboard', session: aSession(), me });

describe('TodayPanel (round 3A)', () => {
  test('Home shows overdue, today and tomorrow’s visits, each with Record', async () => {
    serveToday({
      overdue: [aBooking({ id: 'B1', person: KEMI, due_at: '2026-12-08T09:00:00Z' })],
      today: [aBooking({ id: 'B2', person: ADA, due_at: '2026-12-10T10:30:00Z' })],
      tomorrow_visits: [aBooking({ id: 'B3', kind: 'visit', person: TOLU, due_at: '2026-12-11T14:00:00Z' })],
    });
    openHome();

    const today = await screen.findByRole('region', { name: 'Today' });
    expect(await within(today).findByText('Thu 10 Dec')).toBeInTheDocument();

    const overdue = await within(today).findByRole('list', { name: 'Overdue (1)' });
    expect(overdue).toHaveTextContent('Call, Tue 8 Dec, 10:00 am');
    expect(within(overdue).getByRole('link', { name: 'Kemi Bello' })).toHaveAttribute(
      'href',
      '/dashboard/members/P2',
    );
    expect(within(overdue).getByRole('link', { name: 'Record the call with Kemi Bello' })).toHaveAttribute(
      'href',
      '/dashboard/members/P2?booking=B1',
    );

    const due = within(today).getByRole('list', { name: 'Today (1)' });
    expect(due).toHaveTextContent('Call, 11:30 am');
    expect(within(due).getByRole('link', { name: 'Record the call with Ada Okafor' })).toHaveAttribute(
      'href',
      '/dashboard/first-timers/P1?booking=B2',
    );

    // A heads-up: nothing to record before it happens.
    const visits = within(today).getByRole('list', { name: 'Tomorrow’s visits (1)' });
    expect(visits).toHaveTextContent('Visit, Fri 11 Dec, 3:00 pm');
    expect(within(visits).getByRole('link', { name: 'Tolu Ojo' })).toHaveAttribute(
      'href',
      '/dashboard/first-timers/P3',
    );
    expect(within(visits).queryByRole('link', { name: /^Record/ })).not.toBeInTheDocument();
  });

  test('lists the messages still to send by hand, each opening its checklist (round C2)', async () => {
    serveToday({
      to_send: [
        {
          id: 'M3',
          channel: 'whatsapp',
          purpose: null,
          excerpt: 'Hello {first_name}, we missed you.',
          to_send: 2,
          created_at: '2026-12-09T09:00:00Z',
        },
        {
          id: 'M4',
          channel: 'whatsapp',
          purpose: 'birthday',
          excerpt: 'Happy birthday, {first_name}!',
          to_send: 1,
          created_at: '2026-12-10T07:00:00Z',
        },
      ],
    });
    openHome();

    const today = await screen.findByRole('region', { name: 'Today' });
    const list = await within(today).findByRole('list', { name: 'To send by hand (2)' });
    expect(within(list).getByRole('link', { name: 'WhatsApp message' })).toHaveAttribute(
      'href',
      '/dashboard/messages/M3',
    );
    expect(within(list).getByRole('link', { name: 'Birthday WhatsApp message' })).toHaveAttribute(
      'href',
      '/dashboard/messages/M4',
    );
    expect(list).toHaveTextContent('2 still to send');
    expect(list).toHaveTextContent('1 still to send');
    expect(list).toHaveTextContent('Hello {first_name}, we missed you.');
  });

  test('shows Nothing booked for today when there’s nothing', async () => {
    serveToday();
    openHome();

    const today = await screen.findByRole('region', { name: 'Today' });
    expect(await within(today).findByText('Nothing booked for today.')).toBeInTheDocument();
    expect(within(today).queryByRole('list')).not.toBeInTheDocument();
  });

  test('while it loads, it has the loaded shape: the day’s heading over two rows', async () => {
    server.use(http.get(`${API}/me/today`, () => new Promise(() => {})));
    openHome();

    const today = await screen.findByRole('region', { name: 'Today' });
    expect(today.querySelectorAll('[data-skeleton-today-heading]')).toHaveLength(1);
    expect(today.querySelectorAll('[data-skeleton-today-row]')).toHaveLength(2);
  });

  test('comes first on Home, above the units and follow-up list', async () => {
    serveToday();
    openHome();

    const today = await screen.findByRole('region', { name: 'Today' });
    const units = screen.getByRole('region', { name: 'Your units' });
    expect(today.compareDocumentPosition(units) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('someone outside Follow-up (an usher) keeps their Home as it was', async () => {
    const seen = serveToday();
    openHome(anUsher());

    expect(await screen.findByRole('region', { name: 'Your units' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Today' })).not.toBeInTheDocument();
    expect(seen.requests).toBe(0);
  });
});
