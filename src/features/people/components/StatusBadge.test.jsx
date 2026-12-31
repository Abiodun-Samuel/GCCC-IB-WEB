import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aStopReason, someFollowUpStatuses } from '@/test/fixtures';
import { renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';
import { StatusBadge } from './StatusBadge';

const FIRST = { timeout: 10_000 };
const render = (props) =>
  renderWithApp({ route: '/', routeList: [{ path: '/', element: <StatusBadge {...props} /> }] });
const churchStatuses = (changes) =>
  server.use(http.get(`${API}/follow-up/statuses`, () => HttpResponse.json({ data: someFollowUpStatuses(changes) })));

describe('StatusBadge (phase C)', () => {
  test('shows the journey status in words', async () => {
    render({ journeyStatus: 'contact_made', stopStatus: null });
    expect(await screen.findByText('Contact made', {}, FIRST)).toBeInTheDocument();
  });

  test('shows the stop status over the journey', async () => {
    render({ journeyStatus: 'invited_back', stopStatus: 'declined_follow_up' });
    expect(await screen.findByText('Declined follow-up', {}, FIRST)).toBeInTheDocument();
    expect(screen.queryByText('Invited back')).not.toBeInTheDocument();
  });
});

describe('StatusBadge with the church’s own statuses (phase M)', () => {
  test('a renamed stage reads in the church’s words and colour', async () => {
    churchStatuses({ stages: { contact_made: { label: 'Reached', colour: 'warning' } } });
    render({ journeyStatus: 'contact_made' });

    expect(await screen.findByText('Reached', {}, FIRST)).toHaveClass('bg-warning-soft');
  });

  test('a church’s own stop reason reads by its name, in a quiet badge', async () => {
    const reason = aStopReason({ label: 'Serving elsewhere' });
    churchStatuses({ reasons: [reason] });
    render({ journeyStatus: 'contact_made', stopStatus: reason.key });

    expect(await screen.findByText('Serving elsewhere', {}, FIRST)).toHaveClass('bg-surface-muted');
  });
});
