import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aFollowUpLeader, aMe, someAttendanceStats } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Phase O: the attendance on the Home of admins and Follow-up leaders, its latest numbers.
const serveStats = (stats = someAttendanceStats()) => {
  const seen = [];
  server.use(
    http.get(`${API}/attendance/stats`, ({ request }) => {
      seen.push(Object.fromEntries(new URL(request.url).searchParams));
      return HttpResponse.json({ data: stats });
    }),
  );
  return seen;
};
const openHome = (me = aMe('admin')) => renderWithApp({ route: '/dashboard', session: aSession(), me });

describe('AttendancePanel (phase O)', () => {
  test('shows each service’s latest attendance and the average over the last 4 weeks', async () => {
    const seen = serveStats();
    openHome();

    const panel = await screen.findByRole('region', { name: 'Attendance' });
    const services = await within(panel).findByRole('list', { name: 'Latest attendance' });
    expect(
      within(services)
        .getAllByRole('listitem')
        .map((row) => row.textContent),
    ).toEqual(['Sunday serviceSun 6 Dec615', 'Friday serviceFri 4 Dec142']);
    expect(panel).toHaveTextContent(
      '367 a service on average over the last 4 weeks. Up 13% on the 4 weeks before.',
    );
    expect(seen).toEqual([{ weeks: '4' }]);
  });

  test('links to the statistics', async () => {
    serveStats();
    openHome(aFollowUpLeader());

    const panel = await screen.findByRole('region', { name: 'Attendance' });
    expect(await within(panel).findByRole('link', { name: 'See the statistics' })).toHaveAttribute(
      'href',
      '/dashboard/attendance/statistics',
    );
  });

  test('says when none was recorded, and where to record it for those who do', async () => {
    serveStats(
      someAttendanceStats({
        summary: { ...someAttendanceStats().summary, services: 0, average: null, change: null },
        by_service: [],
        trend: [],
      }),
    );
    openHome();

    const panel = await screen.findByRole('region', { name: 'Attendance' });
    expect(
      await within(panel).findByText('No attendance was recorded in the last 4 weeks.'),
    ).toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: 'Record attendance' })).toHaveAttribute(
      'href',
      '/dashboard/attendance',
    );
  });

  test('a Follow-up leader, who records none, isn’t sent to record it', async () => {
    serveStats(
      someAttendanceStats({ by_service: [], summary: { ...someAttendanceStats().summary, services: 0 } }),
    );
    openHome(aFollowUpLeader());

    const panel = await screen.findByRole('region', { name: 'Attendance' });
    await within(panel).findByText('No attendance was recorded in the last 4 weeks.');
    expect(within(panel).queryByRole('link', { name: 'Record attendance' })).not.toBeInTheDocument();
  });

  test('while loading, it mirrors the panel: two services and the average', async () => {
    server.use(http.get(`${API}/attendance/stats`, () => new Promise(() => {})));
    openHome();

    const panel = await screen.findByRole('region', { name: 'Attendance' });
    expect(panel.querySelectorAll('[data-skeleton-attendance]')).toHaveLength(2);
    expect(panel.querySelectorAll('[data-skeleton-average]')).toHaveLength(1);
  });
});
