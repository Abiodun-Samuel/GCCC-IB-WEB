import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { aBooking, aMe, aPerson, paginated } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const ID = aPerson().id;
const ME = aMe('worker');
const BISI = { id: '01JACCOUNTBISI000000000000', name: 'Bisi Ade' };
const KEMI = { id: '01JACCOUNTKEMI000000000000', name: 'Kemi Ade', sees_all_people: true };

/** Serves the person, their open bookings, the Follow-up members, and records what's sent. */
const serve = ({ bookings = [aBooking()], person = aPerson() } = {}) => {
  const seen = { path: null, body: null, bookings };
  const keep = async (request, path) => {
    seen.path = path;
    seen.body = await request.json();
  };
  server.use(
    http.get(`${API}/people/${ID}`, () => HttpResponse.json({ data: person })),
    http.get(`${API}/people/${ID}/timeline`, () =>
      HttpResponse.json({ data: [], links: {}, meta: { next_cursor: null } }),
    ),
    http.get(`${API}/people/${ID}/bookings`, () => HttpResponse.json(paginated(seen.bookings))),
    http.get(`${API}/people/assignees`, () =>
      HttpResponse.json(
        paginated([
          { id: ME.account.id, name: 'Tunde Adebayo', sees_all_people: false },
          { ...BISI, sees_all_people: false },
          KEMI,
        ]),
      ),
    ),
    http.post(`${API}/people/${ID}/contacts`, () =>
      HttpResponse.json(
        { data: { id: 'A1', kind: 'call', status: 'missed', outcome: 'wrong_number' } },
        { status: 201 },
      ),
    ),
    http.post(`${API}/people/${ID}/stop`, () => {
      // Stopping their follow-up cancels their open bookings.
      seen.bookings = [];
      return HttpResponse.json({ data: { ...person, stop_status: 'not_reachable' } });
    }),
    http.post(`${API}/people/${ID}/bookings`, async ({ request }) => {
      await keep(request, 'book');
      return HttpResponse.json({ data: aBooking({ id: 'B2', kind: seen.body.kind }) }, { status: 201 });
    }),
    http.patch(`${API}/bookings/:id`, async ({ request, params }) => {
      await keep(request, `move ${params.id}`);
      return HttpResponse.json({ data: aBooking() });
    }),
    http.post(`${API}/bookings/:id/cancel`, async ({ request, params }) => {
      await keep(request, `cancel ${params.id}`);
      seen.bookings = [];
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return seen;
};

const open = (route = `/dashboard/first-timers/${ID}`) => renderWithApp({ route, session: aSession(), me: ME });
const booked = async () => screen.findByRole('region', { name: 'Booked' });

/** Types a date into a DatePicker's day, month and year segments. */
const typeDay = async (user, scope, label, dayMonthYear) => {
  const [day] = within(within(scope).getByRole('group', { name: label })).getAllByRole('spinbutton');
  await user.click(day);
  await user.keyboard(dayMonthYear);
};

describe('BookedCard (round 3A)', () => {
  beforeEach(() => {
    // Monday 7 December 2026, 10:00 in Lagos.
    vi.useFakeTimers({ now: new Date('2026-12-07T09:00:00Z'), toFake: ['Date'] });
  });
  afterEach(() => vi.useRealTimers());

  test('the Booked card lists open bookings with Record, Move and Cancel', async () => {
    serve({ bookings: [aBooking({ users: [{ id: ME.account.id, name: 'Tunde Adebayo' }, BISI] })] });
    open();

    const card = await booked();
    const row = await within(card).findByRole('listitem');
    expect(row).toHaveTextContent('Call on Thu 10 Dec, 11:30 am');
    expect(row).toHaveTextContent('With Tunde Adebayo and Bisi Ade');
    for (const action of ['Record', 'Move', 'Cancel'])
      expect(within(row).getByRole('button', { name: action })).toBeInTheDocument();
  });

  test('says when nothing is booked, and leaves out the actions for someone who can’t edit them', async () => {
    serve({ bookings: [], person: aPerson({ can: { ...aPerson().can, update: false } }) });
    open();

    const card = await booked();
    expect(await within(card).findByText('Nothing booked.')).toBeInTheDocument();
    expect(within(card).queryByRole('button', { name: 'Book' })).not.toBeInTheDocument();
  });

  test('the record box’s For starts at a contact that wasn’t booked, in plain words (phase O)', async () => {
    serve();
    open();
    await booked();

    const box = screen.getByRole('form', { name: 'Record what happened' });
    expect(await within(box).findByRole('button', { name: /For/ })).toHaveTextContent('Not a booked call or visit');
  });

  test('Record sets the record box to that booking', async () => {
    serve();
    const { user } = open();

    await user.click(await within(await booked()).findByRole('button', { name: 'Record' }));

    const box = screen.getByRole('form', { name: 'Record what happened' });
    expect(within(box).getByRole('button', { name: /For/ })).toHaveTextContent(
      'The call booked for Thu 10 Dec, 11:30 am',
    );
    expect(
      within(within(box).getByRole('radiogroup', { name: 'How' })).getByRole('radio', { name: 'Call' }),
    ).toBeChecked();
  });

  test('books a call with the person’s member chosen to do it', async () => {
    const seen = serve({ bookings: [] });
    const { user } = open();

    await user.click(await within(await booked()).findByRole('button', { name: 'Book' }));
    const dialog = await screen.findByRole('dialog', { name: 'Book a call or visit' });
    expect(within(dialog).getByRole('button', { name: /Who/ })).toHaveTextContent('Tunde Adebayo');
    await user.click(within(dialog).getByText('Call', { exact: true }));
    await typeDay(user, dialog, 'Day', '10122026');
    await user.click(within(dialog).getByRole('button', { name: /Time/ }));
    await user.click(await screen.findByRole('option', { name: '11:30 am' }));
    await user.click(within(dialog).getByRole('button', { name: 'Book' }));

    await waitFor(() =>
      expect(seen.body).toEqual({
        kind: 'call',
        due_on: '2026-12-10',
        due_time: '11:30',
        user_ids: [ME.account.id],
      }),
    );
    expect(await screen.findByText('Booked.')).toBeInTheDocument();
  });

  test('Who offers only Follow-up members who may open the person: their member, whoever added them, and leaders', async () => {
    serve({ bookings: [] });
    const { user } = open();

    await user.click(await within(await booked()).findByRole('button', { name: 'Book' }));
    const dialog = await screen.findByRole('dialog', { name: 'Book a call or visit' });
    await user.click(within(dialog).getByRole('button', { name: /Who/ }));

    const options = (await screen.findAllByRole('option')).map((option) => option.textContent);
    expect(options).toEqual(['Tunde Adebayo', 'Kemi Ade']);
  });

  test('someone stopped has nothing to book: no Book, and no next step when recording', async () => {
    serve({ bookings: [], person: aPerson({ stop_status: 'moved_away' }) });
    open();

    const card = await booked();
    expect(await within(card).findByText('Nothing booked.')).toBeInTheDocument();
    expect(within(card).queryByRole('button', { name: 'Book' })).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'Book the next step' })).not.toBeInTheDocument();
  });

  test('marking someone “Not reachable” after a wrong number empties their Booked card (phase C)', async () => {
    serve();
    const { user } = open();
    expect(await within(await booked()).findByRole('listitem')).toBeInTheDocument();

    const box = screen.getByRole('form', { name: 'Record what happened' });
    await user.click(
      within(within(box).getByRole('radiogroup', { name: 'How' })).getByText('Call', { exact: true }),
    );
    await user.click(
      within(within(box).getByRole('radiogroup', { name: 'Outcome' })).getByText('Wrong number', {
        exact: true,
      }),
    );
    await user.click(within(box).getByRole('button', { name: 'Save' }));
    const dialog = await screen.findByRole('dialog', { name: 'Not reachable' });
    await user.type(within(dialog).getByLabelText('Note'), 'The number is dead');
    await user.click(within(dialog).getByRole('button', { name: 'Mark “Not reachable”' }));

    expect(await within(await booked()).findByText('Nothing booked.')).toBeInTheDocument();
  });

  test('moves a booking to another time, with a reason', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(await within(await booked()).findByRole('button', { name: 'Move' }));
    const dialog = await screen.findByRole('dialog', { name: 'Move the call' });
    await user.click(within(dialog).getByRole('button', { name: /Time/ }));
    await user.click(await screen.findByRole('option', { name: '4:00 pm' }));
    await user.click(within(dialog).getByRole('button', { name: 'Move' }));
    expect(await within(dialog).findByText('Say why it’s moving.')).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText('Why'), 'She’s at work till 3.');
    await user.click(within(dialog).getByRole('button', { name: 'Move' }));

    await waitFor(() =>
      expect(seen.body).toEqual({
        due_on: '2026-12-10',
        due_time: '16:00',
        user_ids: [ME.account.id],
        reason: 'She’s at work till 3.',
      }),
    );
    expect(seen.path).toBe(`move ${aBooking().id}`);
    expect(await screen.findByText('Moved.')).toBeInTheDocument();
  });

  test('cancels a booking, with a reason', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(await within(await booked()).findByRole('button', { name: 'Cancel' }));
    const dialog = await screen.findByRole('dialog', { name: 'Cancel the call?' });
    expect(dialog).toHaveTextContent('It’s booked for Thu 10 Dec, 11:30 am with Tunde Adebayo.');
    await user.type(within(dialog).getByLabelText('Why'), 'She asked us not to call.');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel the call' }));

    await waitFor(() => expect(seen.body).toEqual({ reason: 'She asked us not to call.' }));
    expect(seen.path).toBe(`cancel ${aBooking().id}`);
    expect(await screen.findByText('Cancelled.')).toBeInTheDocument();
    expect(await within(await booked()).findByText('Nothing booked.')).toBeInTheDocument();
  });
});
