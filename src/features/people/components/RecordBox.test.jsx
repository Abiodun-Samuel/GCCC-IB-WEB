import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';
import { aMe, aPerson, aTimelineEntry, paginated, someFollowUpStatuses } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const ID = aPerson().id;

/** Serves the person and a timeline that grows when something is recorded. */
const serve = ({ answer, person = aPerson() } = {}) => {
  const seen = { body: null, entries: [aTimelineEntry()] };
  server.use(
    http.get(`${API}/people/${ID}`, () => HttpResponse.json({ data: person })),
    http.get(`${API}/people/${ID}/timeline`, () =>
      HttpResponse.json({ data: seen.entries, links: {}, meta: { next_cursor: null } }),
    ),
    http.get(`${API}/people/${ID}/bookings`, () => HttpResponse.json(paginated([]))),
    http.post(`${API}/people/${ID}/contacts`, async ({ request }) => {
      seen.body = await request.json();
      if (answer) return answer();
      const entry = aTimelineEntry({
        id: 'E9',
        kind: 'contact',
        details: { kind: seen.body.kind, outcome: seen.body.outcome },
        note: seen.body.notes,
      });
      seen.entries = [entry, ...seen.entries];
      return HttpResponse.json(
        { data: { id: 'A1', kind: seen.body.kind, status: 'done', outcome: seen.body.outcome } },
        { status: 201 },
      );
    }),
  );
  return seen;
};

const open = () => renderWithApp({ route: `/dashboard/first-timers/${ID}`, session: aSession(), me: aMe('worker') });
const pick = async (user, group, option) =>
  user.click(
    within(await screen.findByRole('radiogroup', { name: group })).getByText(option, { exact: true }),
  );

describe('RecordBox (round 3A)', () => {
  test('records a call with an outcome and notes, onto the timeline', async () => {
    const seen = serve();
    const { user } = open();

    await pick(user, 'How', 'Call');
    await pick(user, 'Outcome', 'Reached');
    await user.type(screen.getByLabelText('What happened (optional)'), 'She’ll come on Sunday.');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(seen.body).toEqual({ kind: 'call', outcome: 'reached', notes: 'She’ll come on Sunday.' }),
    );
    expect(await screen.findByText('Recorded.')).toBeInTheDocument();
    expect(
      await within(screen.getByRole('region', { name: 'Timeline' })).findByText(
        'Call by Tunde Adebayo: reached.',
      ),
    ).toBeInTheDocument();
  });

  test('asks how and what happened first', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Choose how.')).toBeInTheDocument();
    expect(screen.getByText('Choose what happened.')).toBeInTheDocument();
    expect(seen.body).toBeNull();
  });

  test('offers Message sent only for WhatsApp, and only Reached for met at church', async () => {
    serve();
    const { user } = open();

    await pick(user, 'How', 'Call');
    const outcome = () => within(screen.getByRole('radiogroup', { name: 'Outcome' }));
    expect(outcome().queryByText('Message sent', { exact: true })).not.toBeInTheDocument();
    await pick(user, 'How', 'WhatsApp');
    expect(outcome().getByText('Message sent', { exact: true })).toBeInTheDocument();
    await pick(user, 'How', 'Met at church');
    expect(
      outcome()
        .getAllByRole('radio')
        .map((radio) => radio.closest('label').textContent),
    ).toEqual(['Reached']);
  });

  test('books a visit from the record box’s next step', async () => {
    // Monday 7 December 2026, 10:00 in Lagos.
    vi.useFakeTimers({ now: new Date('2026-12-07T09:00:00Z'), toFake: ['Date'] });
    const seen = serve();
    const me = aMe('worker').account.id;
    server.use(
      http.get(`${API}/people/assignees`, () =>
        HttpResponse.json(paginated([{ id: me, name: 'Tunde Adebayo' }])),
      ),
    );
    const { user } = open();

    await pick(user, 'How', 'Call');
    await pick(user, 'Outcome', 'Reached');
    await user.click(screen.getByRole('checkbox', { name: 'Book the next step' }));
    await pick(user, 'Next step', 'Visit');
    const box = screen.getByRole('form', { name: 'Record what happened' });
    const [day] = within(within(box).getByRole('group', { name: 'Day' })).getAllByRole('spinbutton');
    await user.click(day);
    await user.keyboard('12122026');
    await user.click(within(box).getByRole('button', { name: /Time/ }));
    await user.click(await screen.findByRole('option', { name: '4:00 pm' }));
    expect(within(box).getByRole('button', { name: /Who/ })).toHaveTextContent('Tunde Adebayo');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(seen.body).toEqual({
        kind: 'call',
        outcome: 'reached',
        notes: null,
        next: { kind: 'visit', due_on: '2026-12-12', due_time: '16:00', user_ids: [me] },
      }),
    );
    expect(await screen.findByText('Recorded and booked.')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Day' })).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  test('sends invited back only for a counted outcome (phase C)', async () => {
    const seen = serve();
    const { user } = open();
    const invited = () => screen.queryByRole('checkbox', { name: 'I invited them back to church' });

    await pick(user, 'How', 'Call');
    expect(invited()).not.toBeInTheDocument();
    await pick(user, 'Outcome', 'No answer');
    expect(invited()).not.toBeInTheDocument();
    await pick(user, 'Outcome', 'Reached');
    await user.click(invited());
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(seen.body).toEqual({ kind: 'call', outcome: 'reached', notes: null, invited_back: true }),
    );
    // The box starts again with the tick cleared.
    await screen.findByText('Recorded.');
    await pick(user, 'How', 'WhatsApp');
    await pick(user, 'Outcome', 'Message sent');
    expect(invited()).not.toBeChecked();
  });

  test('doesn’t ask about inviting back someone already invited back, or a member (phase C)', async () => {
    const seen = serve({ person: aPerson({ journey_status: 'invited_back' }) });
    const { user, unmount } = open();

    await pick(user, 'How', 'Call');
    await pick(user, 'Outcome', 'Reached');
    expect(screen.queryByRole('checkbox', { name: 'I invited them back to church' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(seen.body).toEqual({ kind: 'call', outcome: 'reached', notes: null }));
    unmount();

    serve({ person: aPerson({ membership: 'member', journey_status: null, source: null }) });
    const second = open();
    await pick(second.user, 'How', 'Visit');
    await pick(second.user, 'Outcome', 'Reached');
    expect(screen.queryByRole('checkbox', { name: 'I invited them back to church' })).not.toBeInTheDocument();
  });

  test('a wrong number offers to mark them “Not reachable” (phase C)', async () => {
    serve();
    const { user } = open();

    await pick(user, 'How', 'Call');
    await pick(user, 'Outcome', 'Wrong number');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('dialog', { name: 'Not reachable' })).toBeInTheDocument();
  });

  test('doesn’t offer “Not reachable” to someone who may not stop their follow-up (phase C minors)', async () => {
    const seen = serve({ person: aPerson({ can: { ...aPerson().can, stop: false } }) });
    const { user } = open();

    await pick(user, 'How', 'Call');
    await pick(user, 'Outcome', 'Wrong number');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Recorded.')).toBeInTheDocument();
    expect(seen.body).toMatchObject({ kind: 'call', outcome: 'wrong_number' });
    expect(screen.queryByRole('dialog', { name: 'Not reachable' })).not.toBeInTheDocument();
  });

  test('offers the church’s own name for “Not reachable”, and nothing once it’s retired (phase M)', async () => {
    const statuses = (reason) =>
      server.use(http.get(`${API}/follow-up/statuses`, () => HttpResponse.json({ data: someFollowUpStatuses({ reasons: [reason] }) })));
    const wrongNumber = async (user) => {
      await pick(user, 'How', 'Call');
      await pick(user, 'Outcome', 'Wrong number');
      await user.click(screen.getByRole('button', { name: 'Save' }));
    };

    statuses({ key: 'not_reachable', label: 'Can’t be reached' });
    serve();
    const first = open();
    await wrongNumber(first.user);
    expect(await screen.findByRole('dialog', { name: 'Can’t be reached' })).toBeInTheDocument();
    first.unmount();

    statuses({ key: 'not_reachable', active: false });
    serve();
    const second = open();
    await wrongNumber(second.user);
    expect(await screen.findByText('Recorded.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
