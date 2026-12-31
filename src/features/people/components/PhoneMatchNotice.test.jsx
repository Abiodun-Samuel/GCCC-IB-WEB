import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { someFollowUpStatuses } from '@/test/fixtures';
import { renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';
import { PhoneMatchNotice } from './PhoneMatchNotice';

const show = (matches, props) =>
  renderWithApp({ routeList: [{ path: '/', element: <PhoneMatchNotice matches={matches} {...props} /> }] });

const DECLINED = { membership: 'first_timer', added_by: 'Bisi Ade', added_on: '2026-11-17', declined_on: '2026-11-20', person_id: null };

describe('PhoneMatchNotice', () => {
  test('says someone came in through the first-timer form when nobody on the staff added them', () => {
    show([{ membership: 'first_timer', added_by: null, added_on: '2026-11-17', declined_on: null, person_id: null }]);

    expect(
      screen.getByText('Already added through the first-timer form on 17 Nov 2026.'),
    ).toBeInTheDocument();
  });

  test('names declining follow-up in the church’s own words (phase M)', async () => {
    server.use(
      http.get(`${API}/follow-up/statuses`, () =>
        HttpResponse.json({ data: someFollowUpStatuses({ reasons: [{ key: 'declined_follow_up', label: 'Asked us to stop' }] }) }),
      ),
    );
    const { unmount } = show([DECLINED]);
    expect(await screen.findByText('Asked us to stop')).toBeInTheDocument();
    expect(screen.getByText('This person declined follow-up on 20 Nov 2026.')).toBeInTheDocument();
    unmount();

    show([DECLINED], { member: true });
    expect(await screen.findByText('Marked “Asked us to stop” on 20 Nov 2026.')).toBeInTheDocument();
  });
});
