import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';
import {
  aMe,
  aMeAs,
  aPerson,
  aPersonRow,
  aTimelineEntry,
  anUsher,
  paginated,
  someFollowUpStatuses,
} from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const PEOPLE = [
  aPersonRow(),
  aPersonRow({
    id: '01JPERSON00000000000000002',
    name: 'Musa Bello',
    journey_status: 'contact_made',
    stop_status: 'declined_follow_up',
    area: 'Agodi',
    assigned_to: { id: 'U2', name: 'Ada Obi' },
  }),
];

/** Serves the people search (and its pickers), recording each request's body. */
const servePeople = (respond = () => HttpResponse.json(paginated(PEOPLE, { counts: { all: 12, mine: 3 } }))) => {
  const queries = [];
  server.use(
    http.post(`${API}/people/search`, async ({ request }) => {
      queries.push(await request.json());
      return respond(queries.length);
    }),
    http.get(`${API}/people/assignees`, () => HttpResponse.json(paginated([{ id: 'U2', name: 'Ada Obi' }]))),
  );
  return queries;
};

const open = (role = 'leader', route = '/dashboard/first-timers') =>
  renderWithApp({ route, session: aSession(), me: aMeAs(role) });

/** Someone outside the Follow-up unit who was given people to follow up (phase B). */
const openAsHelper = (route = '/dashboard/first-timers') =>
  renderWithApp({
    route,
    session: aSession(),
    me: anUsher({ access: { works_with_people: true, adds_people: false, sees_first_timers: false } }),
  });

describe('FirstTimersPage (phase O)', () => {
  test('lists people with their status, area and assignee', async () => {
    servePeople();
    open();

    // The file's first render pays for loading the page's parts while every test file runs at once.
    const table = await screen.findByRole('table', { name: 'First timers' }, { timeout: 10000 });
    const [ada, musa] = within(table).getAllByRole('row').slice(1);
    expect(within(ada).getByRole('link', { name: 'Ada Okafor' })).toHaveAttribute(
      'href',
      '/dashboard/first-timers/01JPERSON00000000000000000',
    );
    expect(ada).toHaveTextContent('Not contacted');
    expect(ada).toHaveTextContent('Bodija');
    expect(ada).toHaveTextContent('Tunde Adebayo');
    expect(musa).toHaveTextContent('Declined follow-up');
    expect(screen.getByRole('link', { name: 'Add a first timer' })).toHaveAttribute(
      'href',
      '/dashboard/first-timers/new',
    );
    expect(screen.getByRole('link', { name: 'Upload a list' })).toHaveAttribute(
      'href',
      '/dashboard/first-timers/upload',
    );
  });

  test.each([['leader'], ['worker']])('the whole Follow-up team sees everyone, with a tab for their own (phase Q): %s', async (role) => {
    const queries = servePeople();
    const { user, router } = open(role);

    const tabs = await screen.findByRole('tablist', { name: 'First timers' });
    await within(tabs).findByRole('tab', { name: 'All, 12 followed up' }, { timeout: 10000 });
    expect(within(tabs).getByRole('tab', { name: /^All/ })).toHaveAttribute('aria-selected', 'true');
    expect(queries[0].filter).not.toHaveProperty('assigned_to');

    await user.click(within(tabs).getByRole('tab', { name: 'Mine, 3 followed up' }));
    await waitFor(() => expect(queries.at(-1)).toMatchObject({ filter: { assigned_to: 'me' }, page: 1 }));
    expect(router.state.location.search).toBe('?assigned_to=me');
    // Their own need no "Assigned to".
    expect(screen.queryByRole('button', { name: /Assigned to/ })).not.toBeInTheDocument();
  });

  test('changing tabs keeps the other filters', async () => {
    const queries = servePeople();
    const { user, router } = open('worker', '/dashboard/first-timers?visit=due');
    await user.click(await screen.findByRole('tab', { name: /^Mine/ }, { timeout: 10000 }));
    await waitFor(() => expect(queries.at(-1)).toMatchObject({ filter: { assigned_to: 'me', visit: 'due' } }));
    expect(router.state.location.search).toBe('?visit=due&assigned_to=me');
  });

  test("opening /dashboard/first-timers?assigned_to=me opens the viewer's own tab", async () => {
    const queries = servePeople();
    open('worker', '/dashboard/first-timers?assigned_to=me');

    await screen.findByRole('table', { name: 'First timers' });
    expect(queries[0]).toMatchObject({ filter: { assigned_to: 'me', status: 'open' } });
    expect(screen.getByRole('tab', { name: /^Mine/ })).toHaveAttribute('aria-selected', 'true');
  });

  test('"Assigned to" offers leaders each account, and a Follow-up member only those nobody has', async () => {
    const queries = servePeople();
    const leader = open('leader');
    await screen.findByRole('table', { name: 'First timers' });
    await leader.user.click(screen.getByRole('button', { name: /Assigned to/ }));
    await screen.findByRole('option', { name: 'Ada Obi' });
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Anyone', 'Nobody', 'Ada Obi']);
    leader.unmount();

    const member = open('worker');
    await screen.findByRole('table', { name: 'First timers' });
    await member.user.click(screen.getByRole('button', { name: /Assigned to/ }));
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Anyone', 'Nobody']);
    await member.user.click(screen.getByRole('option', { name: 'Nobody' }));
    await waitFor(() => expect(queries.at(-1)).toMatchObject({ filter: { assigned_to: 'none' } }));
  });

  test('someone outside the unit sees only those given to them: no tabs, no "Assigned to", no form card', async () => {
    servePeople(() => HttpResponse.json(paginated(PEOPLE)));
    openAsHelper();
    await screen.findByRole('table', { name: 'First timers' });
    expect(screen.queryByRole('tab')).toBeNull();
    expect(screen.queryByRole('button', { name: /Assigned to/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'First-timer form' })).not.toBeInTheDocument();
    expect(screen.getByText('The first timers assigned to you.')).toBeInTheDocument();
  });

  test('the first-timer form is there to show or send, with its settings for admins (phase Q)', async () => {
    servePeople();
    const { unmount } = open('worker');
    const card = await screen.findByRole('region', { name: 'First-timer form' });
    expect(await within(card).findByText('localhost:5173/first-timer')).toBeInTheDocument();
    expect(within(card).queryByRole('link', { name: 'Edit form' })).not.toBeInTheDocument();
    unmount();

    open('admin');
    expect(
      await within(await screen.findByRole('region', { name: 'First-timer form' })).findByRole('link', { name: 'Edit form' }),
    ).toHaveAttribute('href', '/dashboard/settings/first-timer-form');
  });

  test('a new search goes back to page 1', async () => {
    const queries = servePeople(() => HttpResponse.json(paginated(PEOPLE, { last_page: 3, total: 50 })));
    const { user } = open();
    await screen.findByRole('table', { name: 'First timers' });

    await user.click(screen.getByRole('button', { name: /next page/i }));
    await waitFor(() => expect(queries.at(-1)).toMatchObject({ page: 2 }));

    await user.type(screen.getByRole('searchbox', { name: 'Search first timers' }), 'Ada{Enter}');
    await waitFor(() => expect(queries.at(-1)).toMatchObject({ search: 'Ada', page: 1 }));
  });

  test('keeps a search out of the address bar', async () => {
    const queries = servePeople();
    const { router, user } = open();
    await screen.findByRole('table', { name: 'First timers' });

    await user.type(screen.getByRole('searchbox', { name: 'Search first timers' }), '0803 123 4567{Enter}');

    await waitFor(() => expect(queries.at(-1)).toMatchObject({ search: '0803 123 4567' }));
    expect(router.state.location.search).toBe('');
  });

  test('is called First timers: one list with a "How they came" filter', async () => {
    const queries = servePeople();
    const { user, router } = open();

    expect(await screen.findByRole('heading', { level: 1, name: 'First timers' })).toBeInTheDocument();
    await screen.findByRole('table', { name: 'First timers' });
    expect(queries[0].filter).not.toHaveProperty('kind');

    const filters = screen.getByRole('search', { name: 'Find first timers' });
    await user.click(within(filters).getByRole('button', { name: /How they came/ }));
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Any way',
      'First-timer form',
      'Evangelism',
      'Outreach',
      'Personal',
    ]);
    await user.click(screen.getByRole('option', { name: 'Personal' }));
    await waitFor(() =>
      expect(queries.at(-1)).toMatchObject({ filter: { source: 'personal', status: 'open' } }),
    );
    expect(router.state.location.search).toBe('?source=personal');
  });

  test('opens with the address’s filter, and says how each row came in', async () => {
    const queries = servePeople(() => HttpResponse.json(paginated([aPersonRow({ source: 'outreach' })])));
    open('leader', '/dashboard/first-timers?source=outreach');

    const table = await screen.findByRole('table', { name: 'First timers' });
    expect(queries[0]).toMatchObject({ filter: { source: 'outreach' } });
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toContain('How they came');
    expect(within(table).getAllByRole('row')[1]).toHaveTextContent('Outreach');
  });

  test('a person opened from the list goes back to the same tab and filters (2C item 14)', async () => {
    servePeople();
    server.use(
      http.get(`${API}/people/${aPerson().id}`, () => HttpResponse.json({ data: aPerson() })),
      http.get(`${API}/people/${aPerson().id}/timeline`, () =>
        HttpResponse.json({ data: [aTimelineEntry()], links: {}, meta: { next_cursor: null } }),
      ),
    );
    const { user } = open('leader', '/dashboard/first-timers?source=outreach&journey=not_contacted');

    await user.click(await screen.findByRole('link', { name: 'Ada Okafor' }));

    expect(await screen.findByRole('link', { name: 'Back to First timers' })).toHaveAttribute(
      'href',
      '/dashboard/first-timers?source=outreach&journey=not_contacted',
    );
  });

  test('each row has an actions menu: Open for everyone, Reassign for leaders (2C item 20)', async () => {
    servePeople();
    server.use(
      http.get(`${API}/people/${aPerson().id}`, () => HttpResponse.json({ data: aPerson() })),
      http.get(`${API}/people/${aPerson().id}/timeline`, () =>
        HttpResponse.json({ data: [], links: {}, meta: { next_cursor: null } }),
      ),
    );
    const { user, router } = open('leader');

    await user.click(await screen.findByRole('button', { name: 'Actions for Ada Okafor' }));
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Open', 'Reassign']);
    await user.click(screen.getByRole('menuitem', { name: 'Reassign' }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('Ada Okafor');
    await user.keyboard('{Escape}');

    await user.click(screen.getByRole('button', { name: 'Actions for Ada Okafor' }));
    await user.click(screen.getByRole('menuitem', { name: 'Open' }));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/dashboard/first-timers/${aPerson().id}`),
    );
  });

  test('a worker’s row menu only opens the person', async () => {
    servePeople();
    const { user } = open('worker');

    await user.click(await screen.findByRole('button', { name: 'Actions for Ada Okafor' }));
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Open']);
  });

  test('ticks people, then emails them from the bar (2C item 1)', async () => {
    servePeople();
    const { user, router } = open('worker');

    const table = await screen.findByRole('table', { name: 'First timers' });
    expect(screen.queryByRole('button', { name: 'Send email' })).not.toBeInTheDocument();
    await user.click(within(table).getByRole('checkbox', { name: 'Select Ada Okafor' }));

    const bar = screen.getByRole('region', { name: 'Selected people' });
    expect(within(bar).getByText('1 selected')).toBeInTheDocument();
    await user.click(within(bar).getByRole('button', { name: 'Send email' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard/messages/new'));
    expect(router.state.location.state).toEqual({
      recipients: [
        { id: aPerson().id, name: 'Ada Okafor', first_name: 'Ada', has_email: false, has_account: false },
      ],
    });
  });

  /** Answers sending welcomes, recording each list of people it's asked for. */
  const serveWelcomes = (answer) => {
    const sent = [];
    server.use(
      http.post(`${API}/people/welcome-emails`, async ({ request }) => {
        sent.push((await request.json()).person_ids);
        return answer();
      }),
    );
    return sent;
  };
  const CAN_WELCOME = { email: true, welcome_email: true };
  const ADA = aPersonRow({ email: 'ada@example.com', can: CAN_WELCOME });
  const TOLU = aPersonRow({ id: 'P3', name: 'Tolu Ojo', email: 'tolu@example.com', can: CAN_WELCOME });
  const WELCOMED = aPersonRow({ id: 'P2', name: 'Musa Bello', welcome_status: 'whatsapp' });

  test('sends the welcome email to those ticked who can get it, once checked (ADR 0061)', async () => {
    servePeople(() => HttpResponse.json(paginated([ADA, WELCOMED, TOLU])));
    const sent = serveWelcomes(() =>
      HttpResponse.json({ data: { sending: [{ id: ADA.id, name: 'Ada Okafor' }, { id: 'P3', name: 'Tolu Ojo' }], skipped: [] } }),
    );
    const { user } = open('worker');

    const table = await screen.findByRole('table', { name: 'First timers' });
    await user.click(within(table).getByRole('checkbox', { name: 'Select Musa Bello' }));
    const bar = screen.getByRole('region', { name: 'Selected people' });
    expect(within(bar).queryByRole('button', { name: 'Send welcome' })).not.toBeInTheDocument();
    await user.click(within(bar).getByRole('checkbox', { name: 'Select all on this page' }));
    await user.click(within(bar).getByRole('button', { name: 'Send welcome' }));

    const asking = await screen.findByRole('alertdialog', { name: 'Send the welcome email to 2 first timers?' });
    expect(asking).toHaveTextContent('1 of the 3 you ticked can’t get it');
    expect(sent).toEqual([]);
    await user.click(within(asking).getByRole('button', { name: 'Send welcome' }));

    expect(await screen.findByText('Welcome emails on their way to 2 first timers.')).toBeInTheDocument();
    expect(sent).toEqual([[ADA.id, 'P3']]);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(screen.queryByText(/selected$/)).not.toBeInTheDocument();
  });

  test('says who wasn’t sent the welcome, and why', async () => {
    servePeople(() => HttpResponse.json(paginated([ADA, TOLU])));
    serveWelcomes(() =>
      HttpResponse.json({ data: { sending: [{ id: ADA.id, name: 'Ada Okafor' }], skipped: [{ id: 'P3', name: 'Tolu Ojo', why: 'address_welcomed' }] } }),
    );
    const { user } = open();

    await user.click(await screen.findByRole('checkbox', { name: 'Select all on this page' }));
    await user.click(screen.getByRole('button', { name: 'Send welcome' }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Send welcome' }));

    const result = await screen.findByRole('dialog', { name: 'Welcome emails on their way to 1 first timer' });
    expect(within(result).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Tolu OjoSomeone with the same address was welcomed there',
      'Ada Okafor',
    ]);
    await user.click(within(result).getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    // Dealt with: nobody stays ticked, and the keyboard is back on the bar.
    expect(screen.queryByText(/selected$/)).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Select all on this page' })).toHaveFocus());
  });

  test('sends one person their welcome email from their row, and keeps asking when it fails', async () => {
    servePeople(() => HttpResponse.json(paginated([ADA, WELCOMED])));
    let fail = true;
    const sent = serveWelcomes(() =>
      fail
        ? HttpResponse.json({ message: 'You can only message the people you follow up.', code: 'forbidden' }, { status: 403 })
        : HttpResponse.json({ data: { sending: [{ id: ADA.id, name: 'Ada Okafor' }], skipped: [] } }),
    );
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Actions for Musa Bello' }));
    expect(screen.queryByRole('menuitem', { name: 'Send welcome email' })).not.toBeInTheDocument();
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Actions for Ada Okafor' }));
    await user.click(screen.getByRole('menuitem', { name: 'Send welcome email' }));

    const asking = await screen.findByRole('alertdialog', { name: 'Send Ada Okafor the welcome email?' });
    await user.click(within(asking).getByRole('button', { name: 'Send welcome' }));
    expect(await screen.findByText('You can only message the people you follow up.')).toBeInTheDocument();
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    fail = false;
    await user.click(within(asking).getByRole('button', { name: 'Send welcome' }));
    expect(await screen.findByText('Welcome email on its way to Ada Okafor.')).toBeInTheDocument();
    expect(sent).toEqual([[ADA.id], [ADA.id]]);
  });

  test('"Select all on this page" ticks every row, and Clear unticks them', async () => {
    servePeople();
    const { user } = open();

    await screen.findByRole('table', { name: 'First timers' });
    await user.click(screen.getByRole('checkbox', { name: 'Select all on this page' }));
    expect(screen.getByRole('checkbox', { name: 'Select Ada Okafor' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Select Musa Bello' })).toBeChecked();
    expect(screen.getByText('2 selected')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByRole('checkbox', { name: 'Select Ada Okafor' })).not.toBeChecked();
    expect(screen.queryByText(/selected$/)).not.toBeInTheDocument();
  });

  test('only people the viewer may email can be ticked, or emailed from their row (2D, a 2C minor)', async () => {
    servePeople(() =>
      HttpResponse.json(
        paginated([
          aPersonRow({ email: 'ada@example.com' }),
          aPersonRow({ id: 'P2', name: 'Musa Bello', email: 'musa@example.com', can: { email: false } }),
        ]),
      ),
    );
    const { user } = open('worker');

    const table = await screen.findByRole('table', { name: 'First timers' });
    expect(within(table).getByRole('checkbox', { name: 'Select Ada Okafor' })).toBeInTheDocument();
    expect(within(table).queryByRole('checkbox', { name: 'Select Musa Bello' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: 'Select all on this page' }));
    expect(screen.getByText('1 selected')).toBeInTheDocument();

    await user.click(within(table).getByRole('button', { name: 'Actions for Musa Bello' }));
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Open']);
  });

  test('a row for someone with an email offers Send email', async () => {
    servePeople(() => HttpResponse.json(paginated([aPersonRow({ email: 'ada@example.com' })])));
    const { user, router } = open('worker');

    await user.click(await screen.findByRole('button', { name: 'Actions for Ada Okafor' }));
    await user.click(screen.getByRole('menuitem', { name: 'Send email' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard/messages/new'));
    expect(router.state.location.state.recipients).toEqual([
      { id: aPerson().id, name: 'Ada Okafor', first_name: 'Ada', has_email: true, has_account: false },
    ]);
  });

  test('lists first timers only, with no Who or Attendance filter: members have their own page', async () => {
    const queries = servePeople();
    open();

    const filters = await screen.findByRole('search', { name: 'Find first timers' });
    await screen.findByRole('table', { name: 'First timers' });
    expect(queries[0]).toMatchObject({ filter: { membership: 'first_timer', status: 'open' } });
    expect(within(filters).queryByRole('button', { name: /Who/ })).not.toBeInTheDocument();
    expect(within(filters).queryByRole('button', { name: /Attendance/ })).not.toBeInTheDocument();
  });

  test('shows a first timer’s two-week visit under their name (phase C)', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-07T09:00:00Z'), toFake: ['Date'] });
    servePeople(() =>
      HttpResponse.json(
        paginated([
          aPersonRow({ visit_due_on: '2026-12-20' }),
          aPersonRow({ id: '01JPERSON00000000000000003', name: 'Kemi Ade', visit_due_on: '2026-12-05' }),
        ]),
      ),
    );
    open();

    const table = await screen.findByRole('table', { name: 'First timers' });
    const [ada, kemi] = within(table).getAllByRole('row').slice(1);
    expect(ada).toHaveTextContent('Visit due by 20 Dec 2026');
    expect(kemi).toHaveTextContent('Visit overdue (due by 5 Dec 2026)');
    vi.useRealTimers();
  });

  test('says when someone last came, once they haven’t in two weeks (phase P)', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-21T09:00:00Z'), toFake: ['Date'] });
    servePeople(() =>
      HttpResponse.json(
        paginated([
          aPersonRow({ last_visit_on: '2026-12-06' }),
          aPersonRow({ id: '01JPERSON00000000000000003', name: 'Kemi Ade', last_visit_on: '2026-12-13' }),
        ]),
      ),
    );
    open();

    const table = await screen.findByRole('table', { name: 'First timers' });
    const [ada, kemi] = within(table).getAllByRole('row').slice(1);
    expect(ada).toHaveTextContent('Last came 6 Dec 2026');
    expect(kemi).not.toHaveTextContent('Last came');
    vi.useRealTimers();
  });

  test('offers adding and uploading only to those who add people (phase B)', async () => {
    servePeople(() => HttpResponse.json(paginated([])));
    renderWithApp({
      route: '/dashboard/first-timers',
      session: aSession(),
      me: aMe('worker', { access: { adds_people: false, follow_up_position: null } }),
    });

    expect(await screen.findByRole('heading', { name: 'No first timers yet' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Add a first timer' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Upload a list' })).not.toBeInTheDocument();
  });

  test('names the journey’s stages in the church’s words, in the list and the filter (phase M)', async () => {
    server.use(
      http.get(`${API}/follow-up/statuses`, () =>
        HttpResponse.json({
          data: someFollowUpStatuses({
            stages: { not_contacted: { label: 'Waiting for a call' }, invited_back: { label: 'Asked back' } },
          }),
        }),
      ),
    );
    const queries = servePeople();
    const { user } = open();
    const table = await screen.findByRole('table', { name: 'First timers' });

    expect(await within(table).findAllByText('Waiting for a call')).not.toHaveLength(0);
    await user.click(screen.getByRole('button', { name: /Journey/ }));
    await user.click(await screen.findByRole('option', { name: 'Asked back' }));
    await waitFor(() => expect(queries.at(-1)).toMatchObject({ filter: { journey: 'invited_back' } }));
  });

  test('filters by journey, stopped and visit (phase C)', async () => {
    const queries = servePeople();
    const { user } = open();
    await screen.findByRole('table', { name: 'First timers' });

    await user.click(screen.getByRole('button', { name: /Journey/ }));
    await user.click(await screen.findByRole('option', { name: 'Invited back' }));
    await waitFor(() => expect(queries.at(-1)).toMatchObject({ filter: { journey: 'invited_back' } }));

    await user.click(screen.getByRole('button', { name: /Status/ }));
    await user.click(await screen.findByRole('option', { name: 'Follow-up stopped' }));
    await waitFor(() =>
      expect(queries.at(-1)).toMatchObject({ filter: { journey: 'invited_back', status: 'stopped' } }),
    );

    await user.click(screen.getByRole('button', { name: /Visit/ }));
    await user.click(await screen.findByRole('option', { name: 'Overdue' }));
    await waitFor(() => expect(queries.at(-1)).toMatchObject({ filter: { visit: 'overdue' } }));
  });

  test('says no one is stopped when nobody is (phase C)', async () => {
    servePeople(() => HttpResponse.json(paginated([])));
    open('leader', '/dashboard/first-timers?status=stopped');

    expect(await screen.findByRole('heading', { name: 'No one’s follow-up has stopped' })).toBeInTheDocument();
  });

  test('an empty church shows "No first timers yet" with Add a first timer', async () => {
    servePeople(() => HttpResponse.json(paginated([])));
    open();

    expect(await screen.findByRole('heading', { name: 'No first timers yet' })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Add a first timer' }).length).toBeGreaterThan(0);
  });

  test('an empty Mine tab says what will show there, not "No one matches" (phase Q)', async () => {
    servePeople(() => HttpResponse.json(paginated([], { counts: { all: 12, mine: 0 } })));
    open('worker', '/dashboard/first-timers?assigned_to=me');
    expect(await screen.findByRole('heading', { name: 'No one is assigned to you' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Mine' })).toBeInTheDocument();
  });

  test('a search with no matches says so', async () => {
    servePeople((count) => HttpResponse.json(paginated(count === 1 ? PEOPLE : [])));
    const { user } = open();
    await screen.findByRole('table', { name: 'First timers' });

    await user.type(screen.getByRole('searchbox', { name: 'Search first timers' }), 'Zainab{Enter}');
    expect(await screen.findByRole('heading', { name: 'No one matches' })).toBeInTheDocument();
  });

  test('an error offers to try again', async () => {
    servePeople(() => HttpResponse.json({ message: 'Server error.', code: 'server_error' }, { status: 500 }));
    open();

    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  test("the loading skeleton has the rows' shape", async () => {
    servePeople(() => new Promise(() => {}));
    open();

    const skeleton = await screen.findByTestId('table-skeleton');
    expect(
      within(skeleton)
        .getAllByRole('columnheader', { hidden: true })
        .map((header) => header.textContent),
    ).toEqual(['Select', 'Name', 'How they came', 'Status', 'Area', 'Assigned to', 'Added', 'Actions']);
    // Each name's face (phase R).
    expect(skeleton.querySelectorAll('tbody [data-skeleton-avatar]')).toHaveLength(6);
  });

  test('shows each first timer’s face, loaded only near the screen (phase R)', async () => {
    const face = 'http://localhost:8000/api/v1/person-photos/01kphoto000000000000000000-face.webp?expires=1&signature=s';
    servePeople(() => HttpResponse.json(paginated([aPersonRow({ face_url: face }), PEOPLE[1]])));
    open();

    const table = await screen.findByRole('table', { name: 'First timers' });
    const [ada, musa] = within(table).getAllByRole('row').slice(1);
    expect(ada.querySelector('img')).toHaveAttribute('src', face);
    expect(ada.querySelector('img')).toHaveAttribute('loading', 'lazy');
    // Without one, their initials.
    expect(musa.querySelector('[data-initials="MB"]')).not.toBeNull();
  });
});

test('has no Team filter: teams are gone (ADR 0022)', async () => {
  renderWithApp({ route: '/dashboard/first-timers', session: aSession(), me: aMeAs('admin') });

  const filters = await screen.findByRole('search', { name: 'Find first timers' });
  expect(within(filters).getByRole('button', { name: /Journey/ })).toBeInTheDocument();
  expect(within(filters).queryByRole('button', { name: /Team/ })).not.toBeInTheDocument();
});

describe('the welcome on First timers (2E, ADR 0023)', () => {
  test('marks first timers not welcomed yet, and filters to them', async () => {
    const queries = servePeople(() =>
      HttpResponse.json(
        paginated([
          aPersonRow({ id: 'P1', name: 'Ada Okafor', welcome_status: 'pending' }),
          aPersonRow({ id: 'P2', name: 'Bisi Ade', welcome_status: 'email_failed' }),
          aPersonRow({ id: 'P3', name: 'Chidi Eze', welcome_status: 'whatsapp' }),
        ]),
      ),
    );
    const { user } = open();

    const table = await screen.findByRole('table', { name: 'First timers' });
    const [ada, bisi, chidi] = within(table).getAllByRole('row').slice(1);
    expect(within(ada).getByText('Not welcomed yet')).toBeInTheDocument();
    expect(within(bisi).getByText('Not welcomed yet')).toBeInTheDocument();
    expect(within(chidi).queryByText('Not welcomed yet')).not.toBeInTheDocument();

    const filters = screen.getByRole('search', { name: 'Find first timers' });
    await user.click(within(filters).getByRole('button', { name: /Welcome/ }));
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Any',
      'Not welcomed yet',
    ]);
    await user.click(screen.getByRole('option', { name: 'Not welcomed yet' }));

    await waitFor(() => expect(queries.at(-1).filter).toMatchObject({ welcome: 'waiting' }));
  });

  test('opens filtered from a link', async () => {
    const queries = servePeople();
    open('worker', '/dashboard/first-timers?assigned_to=me&welcome=waiting');

    await screen.findByRole('table', { name: 'First timers' });
    expect(queries.at(-1).filter).toMatchObject({ assigned_to: 'me', welcome: 'waiting' });
  });
});

describe('who stopped coming (phase P)', () => {
  test('the Last came filter asks for those who haven’t come in two weeks', async () => {
    const queries = servePeople();
    const { user, router } = open();

    await screen.findByRole('table', { name: 'First timers' });
    const filters = screen.getByRole('search', { name: 'Find first timers' });
    await user.click(within(filters).getByRole('button', { name: /Last came/ }));
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Any time', 'Over 2 weeks ago']);
    await user.click(screen.getByRole('option', { name: 'Over 2 weeks ago' }));

    await waitFor(() => expect(queries.at(-1).filter).toMatchObject({ away: '1' }));
    expect(router.state.location.search).toContain('away=1');
  });

  test('opens filtered from the reminder’s link', async () => {
    const queries = servePeople();
    open('worker', '/dashboard/first-timers?away=1');

    await screen.findByRole('table', { name: 'First timers' });
    expect(queries.at(-1).filter).toMatchObject({ away: '1' });
    expect(
      within(screen.getByRole('search', { name: 'Find first timers' })).getByRole('button', { name: /Last came/ }),
    ).toHaveTextContent('Over 2 weeks ago');
  });
});

describe('who nobody has contacted (round 3A)', () => {
  test('the Contact filter asks for people not contacted for a week', async () => {
    const queries = servePeople();
    const { user } = open();

    await screen.findByRole('table', { name: 'First timers' });
    const filters = screen.getByRole('search', { name: 'Find first timers' });
    await user.click(within(filters).getByRole('button', { name: /Contact/ }));
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Any',
      'Not contacted for a week',
    ]);
    await user.click(screen.getByRole('option', { name: 'Not contacted for a week' }));

    await waitFor(() => expect(queries.at(-1).filter).toMatchObject({ quiet: '1' }));
  });

  test('opens filtered from the Monday email’s link', async () => {
    const queries = servePeople();
    open('admin', '/dashboard/first-timers?quiet=1');

    await screen.findByRole('table', { name: 'First timers' });
    expect(queries.at(-1).filter).toMatchObject({ quiet: '1' });
    expect(
      within(screen.getByRole('search', { name: 'Find first timers' })).getByRole('button', {
        name: /Contact/,
      }),
    ).toHaveTextContent('Not contacted for a week');
  });
});
