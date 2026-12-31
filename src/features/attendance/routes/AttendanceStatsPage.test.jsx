import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aFollowUpLeader, aMe, aService, anUsher, paginated, someAttendanceStats } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Attendance statistics (phase O; owner, 2026-12-13: "create an analytics, detailed stats for the attendance too").
const FIRST = { timeout: 10_000 };
const ROUTE = '/dashboard/attendance/statistics';
const SUNDAY = aService();
const FRIDAY = aService({
  id: '01JSERVICEFRIDAY0000000000',
  name: 'Friday service',
  weekday: 5,
  mode: 'online',
  starts_at: '17:30',
});

/** Serves the statistics and the services, and keeps the questions asked. */
function serve(stats = someAttendanceStats()) {
  const asked = [];
  server.use(
    http.get(`${API}/attendance/stats`, ({ request }) => {
      const query = new URL(request.url).searchParams;
      asked.push({ weeks: query.get('weeks'), service: query.get('service') });
      return HttpResponse.json({ data: stats });
    }),
    http.get(`${API}/services`, () => HttpResponse.json(paginated([SUNDAY, FRIDAY]))),
  );
  return asked;
}

const open = (me = anUsher()) => renderWithApp({ route: ROUTE, session: aSession(), me });
const rowsOf = (table) =>
  within(table)
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    );

describe('AttendanceStatsPage', () => {
  test('the period at a glance: the average with its change, services recorded, the highest, and online', async () => {
    serve();
    open();

    const glance = await screen.findByRole('region', { name: 'Attendance at a glance' }, FIRST);
    expect(within(glance).getByText('15 Nov 2026 to 12 Dec 2026')).toBeInTheDocument();
    const tile = (label) => within(glance).getByText(label).closest('div');
    expect(tile('Average attendance')).toHaveTextContent('367');
    expect(tile('Average attendance')).toHaveTextContent('Up 13% on the 4 weeks before');
    expect(tile('Services recorded')).toHaveTextContent('3');
    expect(tile('Highest')).toHaveTextContent('615');
    expect(tile('Highest')).toHaveTextContent('Sunday service, Sun 6 Dec');
    expect(tile('Joined online')).toHaveTextContent('380');
  });

  test('who came in person, each with their share', async () => {
    serve();
    open();

    const people = await screen.findByRole('list', { name: 'Who came in person' }, FIRST);
    expect(
      within(people)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Men230(32%)', 'Women330(46%)', 'Children160(22%)']);
  });

  // E2E at 375px: three columns of "Women 1,939 (50%)" ran off a phone's screen.
  test('the three wrap as whole items on a phone, never squeezed into columns', async () => {
    serve();
    open();

    const people = await screen.findByRole('list', { name: 'Who came in person' }, FIRST);
    expect(people).toHaveClass('flex', 'flex-wrap');
    expect(people).not.toHaveClass('grid');
    for (const item of within(people).getAllByRole('listitem')) expect(item).toHaveClass('whitespace-nowrap');
  });

  test('while another period loads, its spinner comes after the pickers, so they line up on a phone', async () => {
    serve();
    const { user } = open();

    await screen.findByRole('region', { name: 'Attendance at a glance' }, FIRST);
    server.use(http.get(`${API}/attendance/stats`, () => new Promise(() => {})));
    await user.click(screen.getByRole('button', { name: /Period/ }));
    await user.click(screen.getByRole('option', { name: 'Last 26 weeks' }));
    const spinner = (await screen.findByText('Loading the statistics')).closest('[role="status"]');
    const service = screen.getByRole('button', { name: /^All services/ });
    expect(service.compareDocumentPosition(spinner) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('a chart of each service over the weeks and one of each month, each with its numbers', async () => {
    serve();
    open();

    const trend = await screen.findByRole('figure', { name: 'Attendance by service' }, FIRST);
    expect(within(trend).getByRole('table')).toHaveTextContent('Sunday service');
    expect(within(trend).getByRole('table')).toHaveTextContent('615');
    const months = screen.getByRole('figure', { name: 'Average per service, each month' });
    expect(within(months).getByRole('table')).toHaveTextContent('Dec 2026');
  });

  test('each chart’s caption has its round icon, loaded and loading (design A)', async () => {
    serve();
    const { unmount } = open();

    await screen.findByRole('figure', { name: 'Attendance by service' }, FIRST);
    const figures = screen.getAllByRole('figure');
    expect(figures).toHaveLength(2);
    for (const figure of figures) expect(figure.querySelectorAll('.bg-primary-100')).toHaveLength(1);
    unmount();

    server.use(http.get(`${API}/attendance/stats`, () => new Promise(() => {})));
    open();
    await screen.findByRole('heading', { level: 1, name: 'Attendance statistics' }, FIRST);
    const captions = document.querySelectorAll('[data-stats-skeleton] [data-chart-caption]');
    for (const caption of captions) expect(caption.querySelectorAll('.bg-primary-100')).toHaveLength(1);
  });

  test('each service: how often, its average, online average, highest, lowest, latest and change', async () => {
    serve();
    open();

    const table = await screen.findByRole('table', { name: 'Each service' }, FIRST);
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual([
      'Service',
      'Times recorded',
      'Average',
      'Online average',
      'Highest',
      'Lowest',
      'Latest',
      'Change',
    ]);
    expect(rowsOf(table)).toEqual([
      ['Sunday service', '2', '479', '119', '615', '343', '615 on Sun 6 Dec 2026', 'Up 17%'],
      [
        'Friday serviceOnline',
        '1',
        '142',
        '142',
        '142',
        '142',
        '142 on Fri 4 Dec 2026',
        'Nothing to compare',
      ],
    ]);
  });

  test('each month: services, men, women, children, online, everyone and the average', async () => {
    serve();
    open();

    const table = await screen.findByRole('table', { name: 'Each month' }, FIRST);
    expect(rowsOf(table)).toEqual([
      ['Nov 2026', '1', '110', '150', '75', '8', '343', '343'],
      ['Dec 2026', '2', '120', '180', '85', '372', '757', '379'],
    ]);
  });

  test('another period or one service asks again', async () => {
    const asked = serve();
    const { user } = open();

    await screen.findByRole('region', { name: 'Attendance at a glance' }, FIRST);
    expect(asked[0]).toEqual({ weeks: '12', service: null });
    await user.click(screen.getByRole('button', { name: /Period/ }));
    await user.click(screen.getByRole('option', { name: 'Last 26 weeks' }));
    await waitFor(() => expect(asked.at(-1)).toEqual({ weeks: '26', service: null }));
    await user.click(screen.getByRole('button', { name: /^All services/ }));
    await user.click(screen.getByRole('option', { name: 'Friday service' }));
    await waitFor(() => expect(asked.at(-1)).toEqual({ weeks: '26', service: FRIDAY.id }));
  });

  test('online never recorded reads “Not recorded”, never 0', async () => {
    const stats = someAttendanceStats();
    serve({ ...stats, summary: { ...stats.summary, online: null } });
    open();

    const glance = await screen.findByRole('region', { name: 'Attendance at a glance' }, FIRST);
    expect(within(glance).getByText('Joined online').closest('div')).toHaveTextContent('Not recorded');
  });

  test('nothing recorded in the weeks: says so', async () => {
    serve(
      someAttendanceStats({
        summary: {
          services: 0,
          total: 0,
          in_person: 0,
          online: null,
          men: 0,
          women: 0,
          children: 0,
          average: null,
          highest: null,
          lowest: null,
          previous: { services: 0, average: null },
          change: null,
        },
        trend: [],
        by_service: [],
        by_month: [],
      }),
    );
    open();

    expect(await screen.findByText('No attendance recorded in these weeks', {}, FIRST)).toBeInTheDocument();
  });

  test('a Follow-up leader sees the statistics; a member who records none doesn’t', async () => {
    serve();
    const { unmount } = open(aFollowUpLeader());
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Attendance statistics' }, FIRST),
    ).toBeInTheDocument();
    unmount();

    open(aMe('worker'));
    expect(
      await screen.findByRole('heading', { name: 'You don’t have access to this page' }, FIRST),
    ).toBeInTheDocument();
  });

  test('while loading, it mirrors the page', async () => {
    serve();
    server.use(http.get(`${API}/attendance/stats`, () => new Promise(() => {})));
    open();

    await screen.findByRole('heading', { level: 1, name: 'Attendance statistics' }, FIRST);
    const skeleton = document.querySelector('[data-stats-skeleton]');
    expect(skeleton).toHaveAttribute('aria-hidden', 'true');
    expect(skeleton.querySelectorAll('[data-testid="stat-tile-skeleton"]')).toHaveLength(4);
    expect(
      [...skeleton.querySelectorAll('[data-chart-caption]')].map((caption) => caption.textContent),
    ).toEqual(['Attendance by service', 'Average per service, each month']);
    expect(skeleton.querySelectorAll('[data-testid="table-skeleton"]')).toHaveLength(2);
  });
});
