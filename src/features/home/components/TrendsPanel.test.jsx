import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aFollowUpLeader, anAnalytics } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Phase G (spec 12): the last 12 weeks on the Home of admins and Follow-up leaders.
const openAsLeader = () => renderWithApp({ route: '/dashboard', session: aSession(), me: aFollowUpLeader() });

describe('TrendsPanel', () => {
  test('shows three stats and the first timers added each week, linking to Analytics (phase O: attendance has its own statistics)', async () => {
    let weeks;
    server.use(
      http.get(`${API}/analytics`, ({ request }) => {
        weeks = new URL(request.url).searchParams.get('weeks');
        return HttpResponse.json({ data: anAnalytics() });
      }),
    );
    openAsLeader();

    const trends = await screen.findByRole('region', { name: 'Trends' });
    const stats = await within(trends).findByRole('list', { name: 'The last 12 weeks' });
    expect(stats).toHaveTextContent('New first timers4');
    expect(stats).toHaveTextContent('Became members25%');
    expect(stats).toHaveTextContent('Two-week visits on time33%');
    expect(within(trends).getByRole('figure', { name: 'First timers added each week' })).toBeInTheDocument();
    expect(within(trends).getByRole('link', { name: 'Open Analytics' })).toHaveAttribute(
      'href',
      '/dashboard/analytics',
    );
    expect(weeks).toBe('12');
  });

  test('while loading, it mirrors the panel: three stats and a chart', async () => {
    server.use(http.get(`${API}/analytics`, () => new Promise(() => {})));
    openAsLeader();

    const trends = await screen.findByRole('region', { name: 'Trends' });
    expect(trends.querySelectorAll('[data-skeleton-compact-stat]')).toHaveLength(3);
    const charts = trends.querySelectorAll('[data-skeleton-chart-card]');
    expect(charts).toHaveLength(1);
    expect(charts[0].querySelector('[data-chart-caption]')).toHaveTextContent('First timers added each week');
    expect(charts[0].querySelector('[data-chart-box]')).toHaveClass('h-56');
  });
});
