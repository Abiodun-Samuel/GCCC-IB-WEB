import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';
import { aFollowUpLeader, anAnalytics } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// jsdom has no canvas: each chart is replaced by its summary.
vi.mock('@/components/ui/ChartFigure/ChartCanvas', () => ({
  default: ({ summary }) => <div role="img" aria-label={summary} />,
}));

// Phase G (spec 12): the charts and stats for admins and Follow-up leaders.
const openAnalytics = () =>
  renderWithApp({ route: '/dashboard/analytics', session: aSession(), me: aFollowUpLeader() });
// Each chart's caption and the height of its box (horizontal bars are taller),
// which the loading placeholders mirror.
// Attendance has its own statistics (phase O); first timers added each week come first.
const CHARTS = [
  ['First timers added each week', 'h-56'],
  ['First timers on the journey', 'h-64'],
  ['How first timers came', 'h-64'],
  ['Two-week visits', 'h-56'],
  ['Who follows up how many', 'h-64'],
  ['Unit sizes', 'h-64'],
];
const shapes = (cards) =>
  [...cards].map((card) => [
    card.querySelector('[data-chart-caption]').textContent,
    card.querySelector('[data-chart-box]').className.match(/\bh-\d+\b/)[0],
  ]);
const tileValue = (label) =>
  within(screen.getByRole('region', { name: 'The period at a glance' }))
    .getByText(label, { selector: 'dt span, dt a' })
    .closest('dt')
    .parentElement.querySelector('dd > span').textContent;

describe('AnalyticsPage', () => {
  test('shows each chart and stat for the period, and changes period', async () => {
    const asked = [];
    server.use(
      http.get(`${API}/analytics`, ({ request }) => {
        asked.push(new URL(request.url).searchParams.get('weeks'));
        return HttpResponse.json({ data: anAnalytics() });
      }),
    );
    const { user } = openAnalytics();

    expect(await screen.findByRole('heading', { level: 1, name: 'Analytics' })).toBeInTheDocument();
    await screen.findByRole('figure', { name: 'First timers added each week' });
    expect(shapes(screen.getAllByRole('figure'))).toEqual(CHARTS);
    expect(tileValue('New first timers')).toBe('4');
    expect(tileValue('Became members')).toBe('25%');
    expect(tileValue('Time to first contact')).toBe('24 h');
    expect(tileValue('Two-week visits on time')).toBe('33%');
    const arrivals = screen.getByRole('figure', { name: 'First timers added each week' });
    expect(
      await within(arrivals).findByRole('img', { name: '4 first timers added; the most, 2, in the week to Thu 3 Dec.' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('figure', { name: /Attendance|Head count|absent/ })).not.toBeInTheDocument();
    expect(asked).toEqual(['12']);

    await user.click(screen.getByRole('button', { name: /Period/ }));
    await user.click(screen.getByRole('option', { name: 'Last 4 weeks' }));
    await waitFor(() => expect(asked).toEqual(['12', '4']));
  });

  test('each chart’s caption has its round icon, loaded and loading (design A)', async () => {
    server.use(http.get(`${API}/analytics`, () => HttpResponse.json({ data: anAnalytics() })));
    const { unmount } = openAnalytics();

    await screen.findByRole('figure', { name: 'First timers added each week' });
    for (const figure of screen.getAllByRole('figure')) expect(figure.querySelectorAll('.bg-primary-100')).toHaveLength(1);
    unmount();

    server.use(http.get(`${API}/analytics`, () => new Promise(() => {})));
    openAnalytics();
    await screen.findAllByTestId('stat-tile-skeleton');
    const cards = document.querySelectorAll('[data-skeleton-chart-card]');
    expect(cards).toHaveLength(6);
    for (const card of cards) expect(card.querySelectorAll('.bg-primary-100')).toHaveLength(1);
  });

  test('while loading, it mirrors the page: four stats and each chart in its place and size', async () => {
    server.use(http.get(`${API}/analytics`, () => new Promise(() => {})));
    openAnalytics();

    expect(await screen.findAllByTestId('stat-tile-skeleton')).toHaveLength(4);
    expect(shapes(document.querySelectorAll('[data-skeleton-chart-card]'))).toEqual(CHARTS);
  });

  test('shows a median under an hour in minutes', async () => {
    server.use(
      http.get(`${API}/analytics`, () =>
        HttpResponse.json({
          data: anAnalytics({
            first_contact: { contacted: 3, within_48h: 3, not_yet: 0, median_hours: 0.4 },
          }),
        }),
      ),
    );
    openAnalytics();

    await screen.findByRole('region', { name: 'The period at a glance' });
    expect(tileValue('Time to first contact')).toBe('24 min');
  });

  test('says a new period is loading while the last one’s numbers stay', async () => {
    server.use(
      http.get(`${API}/analytics`, ({ request }) =>
        new URL(request.url).searchParams.get('weeks') === '4'
          ? new Promise(() => {})
          : HttpResponse.json({ data: anAnalytics() }),
      ),
    );
    const { user } = openAnalytics();
    await screen.findByRole('region', { name: 'The period at a glance' });
    expect(screen.queryByText('Loading the last 4 weeks')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Period/ }));
    await user.click(screen.getByRole('option', { name: 'Last 4 weeks' }));

    expect((await screen.findByText('Loading the last 4 weeks')).closest('[role="status"]')).not.toBeNull();
    expect(screen.getByRole('region', { name: 'The period at a glance' })).toBeInTheDocument();
    expect(document.querySelector('[aria-busy="true"]')).toContainElement(
      screen.getByRole('region', { name: 'The period at a glance' }),
    );
  });

  test('says when the church has nothing yet', async () => {
    server.use(
      http.get(`${API}/analytics`, () =>
        HttpResponse.json({
          data: anAnalytics({
            arrivals: anAnalytics().arrivals.map((row) => ({ ...row, first_timers: 0 })),
            funnel: anAnalytics().funnel.map((row) => ({ ...row, count: 0 })),
            cohort: 0,
            integrated: 0,
            integration_rate: null,
            first_contact: { contacted: 0, within_48h: 0, not_yet: 0, median_hours: null },
            visits: { due: 0, on_time: 0, late: 0, not_done: 0 },
            sources: [],
            load: [],
            units: [],
          }),
        }),
      ),
    );
    openAnalytics();

    const arrivals = await screen.findByRole('figure', { name: 'First timers added each week' });
    expect(arrivals).toHaveTextContent('No first timers were added in these weeks.');
    expect(tileValue('Became members')).toBe('None yet');
    expect(tileValue('Time to first contact')).toBe('None yet');
    expect(screen.queryByText(/NaN/)).not.toBeInTheDocument();
  });
});
