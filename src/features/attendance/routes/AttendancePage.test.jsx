import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  aFollowUpLeader,
  aMe,
  anAttendance,
  anAttendanceSetup,
  anOnlineAttendance,
  anUsher,
  aUnit,
  paginated,
} from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Attendance (phase O; owner, 2026-12-13: "the real and new attendance should be the current service count",
// "no boys and girls, just men women and children and online (optional)").
const FIRST = { timeout: 10_000 };
const ROUTE = '/dashboard/attendance';
const SUNDAY = {
  id: '01JSERVICESUNDAY0000000000',
  name: 'Sunday service',
  kind: 'weekly',
  mode: 'onsite',
  weekday: 0,
  held_on: null,
};
const FRIDAY = {
  id: '01JSERVICEFRIDAY0000000000',
  name: 'Friday service',
  kind: 'weekly',
  mode: 'online',
  weekday: 5,
  held_on: null,
};
const TUESDAY = {
  id: '01JSERVICETUESDAY000000000',
  name: 'Tuesday service',
  kind: 'weekly',
  mode: 'onsite',
  weekday: 2,
  held_on: null,
};
const OPEN_TO_EDIT = { update: true, finalise: false, reopen: false, delete: false };

/** Serves the list and the form's setup, and keeps what the page sends. */
function serve({ list = [anAttendance()], setup = anAttendanceSetup() } = {}) {
  const sent = [];
  const keep =
    (name) =>
    async ({ request, params }) => {
      const body = ['POST', 'PATCH', 'PUT'].includes(request.method)
        ? await request.json().catch(() => null)
        : null;
      sent.push({ name, params: { ...params }, body });
      if (request.method === 'DELETE') return new HttpResponse(null, { status: 204 });
      if (name === 'unit') return HttpResponse.json({ data: { unit: { id: body.unit_id, name: 'Media' } } });
      return HttpResponse.json({ data: anAttendance(body ?? {}) }, { status: name === 'create' ? 201 : 200 });
    };
  server.use(
    http.get(`${API}/attendance`, () => HttpResponse.json(paginated(list, { per_page: 20 }))),
    http.get(`${API}/attendance/setup`, () => HttpResponse.json({ data: setup })),
    http.post(`${API}/attendance`, keep('create')),
    http.patch(`${API}/attendance/:attendance`, keep('update')),
    http.delete(`${API}/attendance/:attendance`, keep('delete')),
    http.post(`${API}/attendance/:attendance/finalise`, keep('finalise')),
    http.post(`${API}/attendance/:attendance/reopen`, keep('reopen')),
    http.put(`${API}/attendance/unit`, keep('unit')),
  );
  return sent;
}

const open = (me = anUsher()) => renderWithApp({ route: ROUTE, session: aSession(), me });
const day = (dialog) =>
  within(within(dialog).getByRole('group', { name: 'Day' }))
    .getAllByRole('spinbutton')
    .map((part) => part.textContent);
const typeInto = async (user, field, value) => {
  await user.clear(field);
  await user.type(field, value);
};
const recordDialog = async (user) => {
  await user.click(await screen.findByRole('button', { name: 'Record attendance' }, FIRST));
  return screen.findByRole('dialog', { name: 'Record attendance' });
};

describe('AttendancePage', () => {
  beforeEach(() => {
    // Monday 7 December 2026, mid-morning in Lagos: last Sunday is the 6th.
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-07T09:00:00Z') });
  });
  afterEach(() => vi.useRealTimers());

  test('shows each day’s attendance: everyone, men, women and children, in person and online, and who recorded it', async () => {
    serve({
      list: [
        anAttendance({ note: 'Heavy rain before the service.' }),
        anOnlineAttendance({ final: true, finalised_by: { id: 'X', name: 'Tunde Lead' } }),
        anAttendance({
          id: '01JATTENDANCE0000000000003',
          service: { id: TUESDAY.id, name: TUESDAY.name, mode: 'onsite' },
          held_on: '2026-12-01',
          online: null,
          total: 385,
        }),
      ],
    });
    open();

    const sunday = await screen.findByRole('region', { name: 'Sun 6 Dec 2026' }, FIRST);
    const card = within(sunday).getByRole('article', { name: 'Sunday service' });
    expect(card).toHaveTextContent('615in all');
    const people = within(card).getByRole('list', { name: 'Who came in person' });
    expect(
      within(people)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Men120', 'Women180', 'Children85']);
    expect(card).toHaveTextContent('In person385');
    expect(card).toHaveTextContent('Online230');
    expect(card).toHaveTextContent('Heavy rain before the service.');
    expect(card).toHaveTextContent('Recorded by Kemi Usher');
    expect(within(card).getByText('Open')).toBeInTheDocument();
    expect(card).not.toHaveTextContent(/Boys|Girls|First timers/);

    // An online service has only its online number.
    const friday = within(screen.getByRole('region', { name: 'Fri 4 Dec 2026' })).getByRole('article', {
      name: /Friday service/,
    });
    expect(friday).toHaveTextContent('142in all');
    expect(friday).toHaveTextContent('Online142');
    expect(within(friday).queryByRole('list', { name: 'Who came in person' })).not.toBeInTheDocument();
    expect(within(friday).getByText('Final')).toBeInTheDocument();
    expect(friday).toHaveTextContent('Finalised by Tunde Lead');

    const tuesday = within(screen.getByRole('region', { name: 'Tue 1 Dec 2026' })).getByRole('article', {
      name: 'Tuesday service',
    });
    expect(tuesday).toHaveTextContent('OnlineNot recorded');
  });

  test('records an onsite service: its last day filled in, men, women and children adding up, online left out', async () => {
    const sent = serve();
    const { user } = open();

    const dialog = await recordDialog(user);
    expect(within(dialog).getByRole('button', { name: /Service/ })).toHaveTextContent('Sunday service');
    expect(day(dialog)).toEqual(['06', '12', '2026']);
    for (const [label, value] of [
      ['Men', '120'],
      ['Women', '180'],
      ['Children', '85'],
    ]) {
      await typeInto(user, within(dialog).getByRole('textbox', { name: label }), value);
    }
    await user.click(within(dialog).getByRole('button', { name: 'Increase Children' }));
    expect(within(dialog).getByRole('status', { name: 'In person' })).toHaveTextContent('386');
    await user.type(within(dialog).getByLabelText(/Note/), 'Rain');
    await user.click(within(dialog).getByRole('button', { name: 'Save attendance' }));

    await waitFor(() =>
      expect(sent.at(-1)).toEqual({
        name: 'create',
        params: {},
        body: {
          service_id: SUNDAY.id,
          held_on: '2026-12-06',
          men: 120,
          women: 180,
          children: 86,
          online: null,
          note: 'Rain',
        },
      }),
    );
    expect(await screen.findByText('Attendance recorded')).toBeInTheDocument();
  });

  test('an online service asks only how many joined online, and needs it', async () => {
    const sent = serve({ setup: anAttendanceSetup({ services: [SUNDAY, FRIDAY] }) });
    const { user } = open();

    const dialog = await recordDialog(user);
    await user.click(within(dialog).getByRole('button', { name: /Service/ }));
    await user.click(screen.getByRole('option', { name: 'Friday service' }));
    expect(day(dialog)).toEqual(['04', '12', '2026']);
    expect(within(dialog).queryByRole('textbox', { name: 'Men' })).not.toBeInTheDocument();
    expect(within(dialog).queryByRole('status', { name: 'In person' })).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Save attendance' }));
    expect(await within(dialog).findByText('Enter how many joined online.')).toBeInTheDocument();

    await typeInto(user, within(dialog).getByRole('textbox', { name: 'Online' }), '142');
    await user.click(within(dialog).getByRole('button', { name: 'Save attendance' }));
    await waitFor(() =>
      expect(sent.at(-1)).toEqual({
        name: 'create',
        params: {},
        body: { service_id: FRIDAY.id, held_on: '2026-12-04', online: 142, note: null },
      }),
    );
  });

  test('with several services, the form starts on the one held last', async () => {
    serve({ setup: anAttendanceSetup({ services: [TUESDAY, SUNDAY] }) });
    const { user } = open();

    const dialog = await recordDialog(user);
    expect(within(dialog).getByRole('button', { name: /Service/ })).toHaveTextContent('Sunday service');
    expect(day(dialog)).toEqual(['06', '12', '2026']);
  });

  test('with several services, the list can be narrowed to one', async () => {
    const asked = [];
    serve({ setup: anAttendanceSetup({ services: [SUNDAY, TUESDAY] }) });
    server.use(
      http.get(`${API}/attendance`, ({ request }) => {
        asked.push(new URL(request.url).searchParams.get('service'));
        return HttpResponse.json(paginated([anAttendance()], { per_page: 20 }));
      }),
    );
    const { user } = open();

    await screen.findByRole('article', { name: 'Sunday service' }, FIRST);
    await user.click(screen.getByRole('button', { name: /^All services/ }));
    await user.click(screen.getByRole('option', { name: 'Tuesday service' }));
    await waitFor(() => expect(asked.at(-1)).toBe(TUESDAY.id));
    expect(asked[0]).toBeNull();
  });

  test('a member of the unit edits open attendance, sending only what changed; finalising is for its leaders and the admins', async () => {
    const sent = serve({ list: [anAttendance({ can: OPEN_TO_EDIT })] });
    const { user } = open();

    await user.click(
      await screen.findByRole('button', { name: 'Actions for Sunday service, Sun 6 Dec 2026' }, FIRST),
    );
    expect(screen.queryByRole('menuitem', { name: 'Finalise' })).not.toBeInTheDocument();
    await user.click(await screen.findByRole('menuitem', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Edit attendance: Sunday service, Sun 6 Dec 2026',
    });
    // The service and day stay as recorded.
    expect(within(dialog).queryByRole('button', { name: /Service/ })).not.toBeInTheDocument();
    await typeInto(user, within(dialog).getByRole('textbox', { name: 'Men' }), '125');
    await user.click(within(dialog).getByRole('button', { name: 'Save attendance' }));

    await waitFor(() =>
      expect(sent.at(-1)).toEqual({
        name: 'update',
        params: { attendance: '01JATTENDANCE0000000000001' },
        body: { men: 125 },
      }),
    );
  });

  test('editing an online service’s attendance offers its online number only', async () => {
    const sent = serve({ list: [anOnlineAttendance({ can: OPEN_TO_EDIT })] });
    const { user } = open();

    await user.click(
      await screen.findByRole('button', { name: 'Actions for Friday service, Fri 4 Dec 2026' }, FIRST),
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Edit attendance: Friday service, Fri 4 Dec 2026',
    });
    expect(within(dialog).queryByRole('textbox', { name: 'Men' })).not.toBeInTheDocument();
    await typeInto(user, within(dialog).getByRole('textbox', { name: 'Online' }), '150');
    await user.click(within(dialog).getByRole('button', { name: 'Save attendance' }));

    await waitFor(() =>
      expect(sent.at(-1)).toEqual({
        name: 'update',
        params: { attendance: '01JATTENDANCE0000000000002' },
        body: { online: 150 },
      }),
    );
  });

  test('an edit of attendance finalised meanwhile says so, and the list catches up', async () => {
    const FINAL = {
      message: 'This attendance has been finalised. A leader of the unit or an admin can reopen it.',
      code: 'attendance_final',
      request_id: 'R',
    };
    const list = [anAttendance({ can: OPEN_TO_EDIT })];
    serve({ list });
    server.use(
      http.patch(`${API}/attendance/:attendance`, () => {
        list[0] = anAttendance({
          final: true,
          finalised_by: { id: 'X', name: 'Tunde Lead' },
          can: { update: false, finalise: false, reopen: false, delete: false },
        });
        return HttpResponse.json(FINAL, { status: 409 });
      }),
    );
    const { user } = open();

    await user.click(
      await screen.findByRole('button', { name: 'Actions for Sunday service, Sun 6 Dec 2026' }, FIRST),
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Edit attendance: Sunday service, Sun 6 Dec 2026',
    });
    await typeInto(user, within(dialog).getByRole('textbox', { name: 'Men' }), '125');
    await user.click(within(dialog).getByRole('button', { name: 'Save attendance' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(FINAL.message);
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(await screen.findByText(/Finalised by Tunde Lead/)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Actions for Sunday service, Sun 6 Dec 2026' }),
    ).not.toBeInTheDocument();
  });

  test('saving an edit with nothing changed sends nothing', async () => {
    const sent = serve({ list: [anAttendance({ can: OPEN_TO_EDIT })] });
    const { user } = open();

    await user.click(
      await screen.findByRole('button', { name: 'Actions for Sunday service, Sun 6 Dec 2026' }, FIRST),
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Edit attendance: Sunday service, Sun 6 Dec 2026',
    });
    await user.click(within(dialog).getByRole('button', { name: 'Save attendance' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(sent).toEqual([]);
  });

  test('a leader finalises attendance, and reopens final attendance', async () => {
    const sent = serve({
      list: [
        anAttendance({ can: { update: true, finalise: true, reopen: false, delete: true } }),
        anOnlineAttendance({
          final: true,
          can: { update: false, finalise: false, reopen: true, delete: false },
        }),
      ],
      setup: anAttendanceSetup({ can: { create: true, finalise: true, choose_unit: false } }),
    });
    const { user } = open(anUsher({}, 'leader'));

    await user.click(
      await screen.findByRole('button', { name: 'Actions for Sunday service, Sun 6 Dec 2026' }, FIRST),
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Finalise' }));
    await user.click(await screen.findByRole('button', { name: 'Finalise' }));
    await waitFor(() =>
      expect(sent.at(-1)).toEqual({
        name: 'finalise',
        params: { attendance: '01JATTENDANCE0000000000001' },
        body: null,
      }),
    );

    await user.click(screen.getByRole('button', { name: 'Actions for Friday service, Fri 4 Dec 2026' }));
    expect(screen.queryByRole('menuitem', { name: 'Edit' })).not.toBeInTheDocument();
    await user.click(await screen.findByRole('menuitem', { name: 'Reopen' }));
    await user.click(await screen.findByRole('button', { name: 'Reopen' }));
    await waitFor(() =>
      expect(sent.at(-1)).toEqual({
        name: 'reopen',
        params: { attendance: '01JATTENDANCE0000000000002' },
        body: null,
      }),
    );
  });

  test('an admin chooses the unit that records attendance, never the Follow-up unit', async () => {
    const sent = serve({
      setup: anAttendanceSetup({ can: { create: true, finalise: true, choose_unit: true } }),
    });
    server.use(
      http.get(`${API}/units`, () =>
        HttpResponse.json(
          paginated([
            aUnit({ id: '01JUNITMEDIA00000000000000', name: 'Media' }),
            aUnit({ id: '01JUNITUSHER00000000000000', name: 'Ushering', kind: 'ushering' }),
            aUnit({ id: '01JUNITF0110WUP00000000000', name: 'Follow-up', kind: 'follow_up' }),
          ]),
        ),
      ),
    );
    const { user } = open(aMe('admin'));

    expect(await screen.findByText(/The Ushering unit records attendance/, {}, FIRST)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Change the unit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Who records attendance' });
    await user.click(within(dialog).getByRole('button', { name: /Unit/ }));
    expect(screen.queryByRole('option', { name: 'Follow-up' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('option', { name: 'Media' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(sent.at(-1)).toEqual({
        name: 'unit',
        params: {},
        body: { unit_id: '01JUNITMEDIA00000000000000' },
      }),
    );
  });

  test('those who may not choose see which unit records it, without the way to change it', async () => {
    serve();
    open();

    expect(await screen.findByText(/The Ushering unit records attendance/, {}, FIRST)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Change the unit' })).not.toBeInTheDocument();
  });

  test('links to the statistics', async () => {
    serve();
    open();

    expect(await screen.findByRole('link', { name: 'Statistics' }, FIRST)).toHaveAttribute(
      'href',
      '/dashboard/attendance/statistics',
    );
  });

  test('is only for those who record attendance: a Follow-up leader has the statistics, not this page', async () => {
    serve();
    open(aFollowUpLeader());

    expect(
      await screen.findByRole('heading', { name: 'You don’t have access to this page' }, FIRST),
    ).toBeInTheDocument();
  });

  test('while the list loads, a day and its cards keep their shape', async () => {
    serve();
    server.use(http.get(`${API}/attendance`, () => new Promise(() => {})));
    open();

    await screen.findByRole('heading', { level: 1, name: 'Attendance' }, FIRST);
    const skeleton = document.querySelector('[data-attendance-skeleton]');
    expect(skeleton).toHaveAttribute('aria-hidden', 'true');
    expect(skeleton.querySelectorAll('[data-attendance-card-skeleton]')).toHaveLength(2);
  });

  test('nothing recorded yet: says so', async () => {
    serve({ list: [] });
    open();

    expect(await screen.findByText('No attendance recorded yet', {}, FIRST)).toBeInTheDocument();
  });
});
