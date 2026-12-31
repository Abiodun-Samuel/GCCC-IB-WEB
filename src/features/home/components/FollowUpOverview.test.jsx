import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aFollowUpLeader, aFollowUpOverview, someFollowUpStatuses } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Phase F (spec 12): the follow-up picture on a Follow-up leader's or admin's Home, each count linking to its list.
const openAsLeader = () => renderWithApp({ route: '/dashboard', session: aSession(), me: aFollowUpLeader() });
const serveOverview = (overview) =>
  server.use(http.get(`${API}/follow-up/overview`, () => HttpResponse.json({ data: overview })));
const WALE = '01JACCOUNTWALE000000000000';

describe('FollowUpOverview', () => {
  test('names the stages in the church’s words (phase M)', async () => {
    server.use(http.get(`${API}/follow-up/statuses`, () => HttpResponse.json({ data: someFollowUpStatuses({ stages: { contact_made: { label: 'Reached' }, second_timer: { label: 'Returning guest' }, not_contacted: { label: 'Waiting for a call' } }, reasons: [{ key: 'moved_away', label: 'Relocated' }] }) })));
    serveOverview(aFollowUpOverview({ pipeline: [{ status: 'not_contacted', count: 3 }] }));
    openAsLeader();

    const pipeline = await screen.findByRole('list', { name: 'First timers by status' }, { timeout: 10_000 });
    expect(await within(pipeline).findByRole('link', { name: 'Waiting for a call 3' })).toBeInTheDocument();
  });

  test('shows first timers by status, visits, waiting and quiet, each linking to First timers', async () => {
    serveOverview(
      aFollowUpOverview({
        pipeline: [
          { status: 'not_contacted', count: 3 },
          { status: 'contact_made', count: 1 },
          { status: 'invited_back', count: 0 },
          { status: 'second_timer', count: 2 },
          { status: 'third_timer', count: 0 },
          { status: 'fourth_timer', count: 1 },
        ],
        visits: { due: 2, overdue: 1 },
        waiting: 1,
        quiet: 4,
        away: 5,
      }),
    );
    openAsLeader();

    const overview = await screen.findByRole('region', { name: 'Follow-up' });
    const pipeline = await within(overview).findByRole('list', { name: 'First timers by status' });
    // Named by what they show, so a voice user can say what they see (WCAG 2.5.3, label in name).
    const notContacted = within(pipeline).getByRole('link', { name: 'Not contacted 3' });
    expect(notContacted).toHaveAttribute('href', '/dashboard/first-timers?journey=not_contacted');
    expect(notContacted).not.toHaveAttribute('aria-label');
    expect(within(pipeline).getByRole('link', { name: 'Fourth timer 1' })).toHaveAttribute(
      'href',
      '/dashboard/first-timers?journey=fourth_timer',
    );
    expect(within(pipeline).getAllByRole('listitem')).toHaveLength(6);

    const attention = within(overview).getByRole('list', { name: 'Needs attention' });
    const links = Object.fromEntries(
      within(attention)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    );
    // Each opens First timers with those first timers (phase O); absences went with the old attendance.
    expect(links).toEqual({
      'Two-week visits overdue 1': '/dashboard/first-timers?visit=overdue',
      'Two-week visits due 2': '/dashboard/first-timers?visit=due',
      'No one assigned yet 1': '/dashboard/first-timers?assigned_to=none',
      'Not contacted for a week 4': '/dashboard/first-timers?quiet=1',
      'Haven’t come in 2 weeks 5': '/dashboard/first-timers?away=1',
    });
  });

  test('lists who follows up how many', async () => {
    serveOverview(
      aFollowUpOverview({
        load: [
          { user_id: WALE, name: 'Wale Bello', people: 3 },
          { user_id: '01JACCOUNTKEMI000000000000', name: 'Kemi Ade', people: 0 },
        ],
        load_total: 4,
      }),
    );
    openAsLeader();

    const overview = await screen.findByRole('region', { name: 'Follow-up' });
    const load = await within(overview).findByRole('list', { name: 'Who follows up how many' });
    expect(within(load).getByRole('link', { name: 'Wale Bello 3' })).toHaveAttribute(
      'href',
      `/dashboard/first-timers?assigned_to=${WALE}`,
    );
    expect(within(load).getByRole('link', { name: 'Kemi Ade 0' })).toBeInTheDocument();
    expect(overview).toHaveTextContent('And 2 more follow-up people.');
  });

  test('while loading, it mirrors the panel: statuses, what needs attention and who follows up', async () => {
    server.use(http.get(`${API}/follow-up/overview`, () => new Promise(() => {})));
    openAsLeader();

    const overview = await screen.findByRole('region', { name: 'Follow-up' });
    // 6 statuses and 5 things needing attention (the absences went in phase O; who stopped coming, phase P).
    expect(overview.querySelectorAll('[data-skeleton-count]')).toHaveLength(11);
    expect(overview.querySelectorAll('[data-skeleton-load]')).toHaveLength(3);
  });
});
