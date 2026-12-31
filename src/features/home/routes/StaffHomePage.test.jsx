import { act, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aFollowUpLeader, aMe, anAccount, anEventCard, anUsher, aPersonRow, aSermonCard, aSignedInPerson, FOLLOW_UP_UNIT, paginated, someFollowUpStatuses } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const DAY = 24 * 3600 * 1000;
const daysAgo = (days) => new Date(Date.now() - days * DAY).toISOString();

const aSummary = (overrides = {}) => ({
  staff: { active: 12, invited: 2 },
  join_requests: { pending: 3, oldest_requested_at: daysAgo(9) },
  follow_up: { members: 9, receiving: 7, overdue_bookings: 0 },
  people: { first_timers: 31, members: 240 },
  units: 6,
  computed_at: new Date().toISOString(),
  ...overrides,
});

const JOINERS = [
  anAccount({
    id: 'J1',
    name: 'Bola Joiner',
    email: 'bola@example.com',
    status: 'pending',
    created_at: daysAgo(9),
  }),
  anAccount({
    id: 'J2',
    name: 'Chidi Joiner',
    email: 'chidi@example.com',
    status: 'pending',
    created_at: daysAgo(2),
  }),
  anAccount({
    id: 'J3',
    name: 'Dayo Joiner',
    email: 'dayo@example.com',
    status: 'pending',
    created_at: daysAgo(1),
  }),
  anAccount({
    id: 'J4',
    name: 'Efe Joiner',
    email: 'efe@example.com',
    status: 'pending',
    created_at: daysAgo(0),
  }),
];

const serveLeaderHome = ({ summary = aSummary(), joiners = JOINERS } = {}) =>
  server.use(
    http.get(`${API}/church/summary`, () => HttpResponse.json({ data: summary })),
    http.get(`${API}/join-requests`, () => HttpResponse.json(paginated(joiners))),
    http.get(`${API}/church/join-link`, () =>
      HttpResponse.json({ data: { url: 'https://followup.example/join/ojodu/abc123', replaced_at: null } }),
    ),
  );

const openHomeAs = (me) => renderWithApp({ route: '/dashboard', session: aSession(), me });
const openHome = (role, overrides) => openHomeAs(aMe(role, overrides));

/** The stat tile whose label links (or reads) `label`. */
const tile = (label) =>
  within(screen.getByRole('main')).getByText(label, { selector: 'dt a, dt span' }).closest('dt')
    .parentElement;

describe('Home for church admins and Follow-up leaders', () => {
  test('greets with the church’s name, not its short form (phase N)', async () => {
    serveLeaderHome();
    openHomeAs(
      aMe('admin', {
        church: { name: 'GCCC Ibadan', short_name: 'GCCC Ib' },
      }),
    );

    expect(await screen.findByText('Here’s how GCCC Ibadan is doing.')).toBeInTheDocument();
  });

  test('greets the admin and shows the four counts with their footers', async () => {
    serveLeaderHome();
    openHome('admin');

    expect(
      await screen.findByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening), Ada$/ }),
    ).toBeInTheDocument();
    expect(screen.getByText('Here’s how GCCC Ojodu is doing.')).toBeInTheDocument();

    await within(await screen.findByRole('main')).findByRole('link', { name: 'Can sign in' });
    // Those who sign in are on Members (phase O).
    expect(within(screen.getByRole('main')).getByRole('link', { name: 'Can sign in' })).toHaveAttribute(
      'href',
      '/dashboard/members?account=active',
    );
    expect(tile('Can sign in')).toHaveTextContent('12');
    expect(tile('Can sign in')).toHaveTextContent('Members who sign in to this app');
    expect(tile('Can sign in')).toHaveTextContent('2 invitations waiting');

    expect(screen.getByRole('link', { name: 'Waiting for approval' })).toHaveAttribute(
      'href',
      '/dashboard/join-requests',
    );
    expect(tile('Waiting for approval')).toHaveTextContent('3');
    expect(screen.getByText('Oldest asked 9 days ago')).toHaveClass('text-warning-ink');

    expect(within(screen.getByRole('main')).getByRole('link', { name: 'Follow-up unit' })).toHaveAttribute(
      'href',
      '/dashboard/units',
    );
    expect(tile('Follow-up unit')).toHaveTextContent('9');
    expect(tile('Follow-up unit')).toHaveTextContent('Members who follow people up');

    expect(within(screen.getByRole('main')).getByRole('link', { name: 'Receiving first timers' })).toHaveAttribute(
      'href',
      '/dashboard/units',
    );
    expect(tile('Receiving first timers')).toHaveTextContent('7');
    expect(tile('Receiving first timers')).toHaveTextContent('Out of 9 Follow-up members');

    expect(screen.getByText('As of just now')).toBeInTheDocument();
  });

  test('the banner copies the join link', async () => {
    serveLeaderHome();
    const { user } = openHome('admin');

    const banner = await screen.findByRole('region', { name: 'Share your join link' });
    expect(banner).toHaveTextContent(
      'Anyone who opens it can ask to join the follow-up team at GCCC Ojodu. You approve each request.',
    );
    expect(within(banner).getByRole('link', { name: 'Join requests' })).toHaveAttribute(
      'href',
      '/dashboard/join-requests',
    );

    await waitFor(() => expect(within(banner).getByRole('button', { name: 'Copy join link' })).toBeEnabled());
    await user.click(within(banner).getByRole('button', { name: 'Copy join link' }));

    expect(await screen.findByText('Join link copied')).toBeInTheDocument();
    await expect(navigator.clipboard.readText()).resolves.toBe('https://followup.example/join/ojodu/abc123');
  });

  test('the waiting panel lists the first three requests and links to them all', async () => {
    serveLeaderHome();
    openHome('admin');

    const panel = await screen.findByRole('region', { name: 'Waiting for approval' });
    await within(panel).findByText('Bola Joiner');
    expect(within(panel).getByText('Chidi Joiner')).toBeInTheDocument();
    expect(within(panel).getByText('Dayo Joiner')).toBeInTheDocument();
    expect(within(panel).queryByText('Efe Joiner')).not.toBeInTheDocument();
    expect(within(panel).getByText('Asked 9 days ago')).toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: 'All requests' })).toHaveAttribute(
      'href',
      '/dashboard/join-requests',
    );
  });

  test('with no one waiting, the footers and the panel say so', async () => {
    serveLeaderHome({
      summary: aSummary({
        staff: { active: 1, invited: 0 },
        join_requests: { pending: 0, oldest_requested_at: null },
        follow_up: { members: 1, receiving: 1 },
      }),
      joiners: [],
    });
    openHome('admin');

    expect(await screen.findByText('No one is waiting')).not.toHaveClass('text-warning-ink');
    expect(screen.getByText('No invitations waiting')).toBeInTheDocument();
    expect(screen.getByText('Out of 1 Follow-up member')).toBeInTheDocument();
    const panel = screen.getByRole('region', { name: 'Waiting for approval' });
    expect(await within(panel).findByText('No one is waiting right now.')).toBeInTheDocument();
  });

  test('a Follow-up leader sees the church’s counts, but not the join link or requests, which are the admin’s (ADR 0022)', async () => {
    let askedForRequests = false;
    serveLeaderHome();
    server.use(
      http.get(`${API}/join-requests`, () => {
        askedForRequests = true;
        return HttpResponse.json({ message: 'Forbidden.', code: 'forbidden' }, { status: 403 });
      }),
    );
    openHomeAs(aFollowUpLeader());

    expect(
      await within(await screen.findByRole('main')).findByRole('link', { name: 'Can sign in' }),
    ).toBeInTheDocument();
    expect(tile('Can sign in')).toHaveTextContent('12');
    expect(tile('Follow-up unit')).toHaveTextContent('9');
    expect(screen.queryByRole('link', { name: 'Waiting for approval' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Share your join link' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Waiting for approval' })).not.toBeInTheDocument();
    expect(askedForRequests).toBe(false);
  });

  test('while a Follow-up leader’s counts load, there are as many loading tiles as tiles', async () => {
    let release;
    serveLeaderHome();
    server.use(
      http.get(
        `${API}/church/summary`,
        () =>
          new Promise((resolve) => {
            release = () => resolve(HttpResponse.json({ data: aSummary() }));
          }),
      ),
    );
    openHomeAs(aFollowUpLeader());

    // Phase F: First timers and Members join the four.
    expect(await screen.findAllByTestId('stat-tile-skeleton')).toHaveLength(6);
    await waitFor(() => expect(release).toBeTypeOf('function'));
    release();
    await within(await screen.findByRole('main')).findByRole('link', { name: 'Can sign in' });
    expect(screen.getByRole('region', { name: 'Your church’s numbers' }).querySelectorAll('dt')).toHaveLength(
      6,
    );
  });

  test('leaders see the overdue bookings count linking to Bookings (round 3A)', async () => {
    serveLeaderHome({ summary: aSummary({ follow_up: { members: 9, receiving: 7, overdue_bookings: 3 } }) });
    openHomeAs(aFollowUpLeader());

    expect(
      await within(await screen.findByRole('main')).findByRole('link', { name: 'Overdue calls and visits' }),
    ).toHaveAttribute('href', '/dashboard/calls-and-visits');
    expect(tile('Overdue calls and visits')).toHaveTextContent('3');
    expect(tile('Overdue calls and visits')).toHaveTextContent('Calls and visits due before today');
    // A leader works with people too: their own Today comes first.
    expect(await screen.findByRole('region', { name: 'Today' })).toBeInTheDocument();
  });

  test('when the counts fail to load, it says so with Try again; the rest of the page still works', async () => {
    let calls = 0;
    serveLeaderHome();
    server.use(
      http.get(`${API}/church/summary`, () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json({ message: 'Server error.', code: 'server_error' }, { status: 500 })
          : HttpResponse.json({ data: aSummary() });
      }),
    );
    const { user } = openHome('admin');

    const alert = await screen.findByRole('alert', {}, { timeout: 5000 });
    expect(alert).toHaveTextContent('We couldn’t load your numbers.');
    expect(screen.getByRole('heading', { level: 1, name: /Ada$/ })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Share your join link' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Waiting for approval' })).toBeInTheDocument();

    await user.click(within(alert).getByRole('button', { name: 'Try again' }));
    expect(
      await within(await screen.findByRole('main')).findByRole('link', { name: 'Can sign in' }),
    ).toBeInTheDocument();
    // Focus lands on the numbers that replaced the alert, rather than dropping to the page.
    await waitFor(() => expect(screen.getByRole('region', { name: 'Your church’s numbers' })).toHaveFocus());
  });

  test('Try again shows it is working while the numbers reload (the loading tiles replace the alert)', async () => {
    let release;
    let calls = 0;
    serveLeaderHome();
    server.use(
      http.get(`${API}/church/summary`, () => {
        calls += 1;
        if (calls === 1)
          return HttpResponse.json({ message: 'Server error.', code: 'server_error' }, { status: 500 });
        return new Promise((resolve) => {
          release = () => resolve(HttpResponse.json({ data: aSummary() }));
        });
      }),
    );
    const { user } = openHome('admin');

    const alert = await screen.findByRole('alert', {}, { timeout: 5000 });
    await user.click(within(alert).getByRole('button', { name: 'Try again' }));
    // An admin's eight tiles: first timers, members (phase F), Glory Team, waiting, Follow-up unit, receiving, overdue bookings, units.
    expect(await screen.findAllByTestId('stat-tile-skeleton')).toHaveLength(8);
    expect(screen.queryByText('We couldn’t load your numbers.')).not.toBeInTheDocument();

    await waitFor(() => expect(release).toBeTypeOf('function'));
    release();
    expect(
      await within(await screen.findByRole('main')).findByRole('link', { name: 'Can sign in' }),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('region', { name: 'Your church’s numbers' })).toHaveFocus());
  });

  test('"As of" is when the numbers arrived, whatever the device clock says', async () => {
    // A phone clock 5 minutes fast sees the server's time as 5 minutes ago.
    serveLeaderHome({
      summary: aSummary({ computed_at: new Date(Date.now() - 5 * 60 * 1000).toISOString() }),
    });
    openHome('admin');

    expect(await screen.findByText('As of just now')).toBeInTheDocument();
  });

  test('when the join link can’t load, the banner says so with Try again instead of a dead button', async () => {
    serveLeaderHome();
    server.use(
      http.get(`${API}/church/join-link`, () =>
        HttpResponse.json({ message: 'Server error.', code: 'server_error' }, { status: 500 }),
      ),
    );
    openHome('admin');

    const banner = await screen.findByRole('region', { name: 'Share your join link' });
    expect(
      await within(banner).findByText('We couldn’t load your join link.', {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(within(banner).getByRole('button', { name: 'Try again' })).toBeEnabled();
    expect(within(banner).queryByRole('button', { name: 'Copy join link' })).not.toBeInTheDocument();
  });

  test('when the waiting list fails to load, the panel says so with Try again, not that no one is waiting', async () => {
    let calls = 0;
    serveLeaderHome();
    server.use(
      http.get(`${API}/join-requests`, () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json({ message: 'Server error.', code: 'server_error' }, { status: 500 })
          : HttpResponse.json(paginated(JOINERS));
      }),
    );
    const { user } = openHome('admin');

    const panel = await screen.findByRole('region', { name: 'Waiting for approval' });
    expect(
      await within(panel).findByText('We couldn’t load the requests.', {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(panel).not.toHaveTextContent('No one is waiting');

    await user.click(within(panel).getByRole('button', { name: 'Try again' }));
    expect(await within(panel).findByText('Bola Joiner')).toBeInTheDocument();
  });

  test('coming back to Home shows fresh counts (after approving someone, say)', async () => {
    let pending = 3;
    serveLeaderHome();
    server.use(
      http.get(`${API}/church/summary`, () =>
        HttpResponse.json({
          data: aSummary({ join_requests: { pending, oldest_requested_at: daysAgo(9) } }),
        }),
      ),
    );
    const { router } = openHome('admin');
    expect(await screen.findByRole('link', { name: 'Waiting for approval' })).toBeInTheDocument();
    expect(tile('Waiting for approval')).toHaveTextContent('3');

    pending = 2;
    await act(() => router.navigate('/dashboard/profile'));
    await act(() => router.navigate('/dashboard'));

    await waitFor(() => expect(tile('Waiting for approval')).toHaveTextContent('2'));
  });
});

describe('the greeting', () => {
  test('uses the person’s first name as they gave it, even when it is two words', async () => {
    openHome('worker', {
      account: { name: 'Mary Jane Watson', first_name: 'Mary Jane', last_name: 'Watson' },
    });
    expect(
      await screen.findByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening), Mary Jane$/ }),
    ).toBeInTheDocument();
  });
});

describe('Home for members', () => {
  test('a Follow-up member sees their units and never asks for the counts', async () => {
    let askedForCounts = false;
    server.use(
      http.get(`${API}/church/summary`, () => {
        askedForCounts = true;
        return HttpResponse.json({ message: 'Forbidden.', code: 'forbidden' }, { status: 403 });
      }),
    );
    openHomeAs(aMe('worker', { account: { units: [{ ...FOLLOW_UP_UNIT, position: 'member' }] } }));

    expect(
      await screen.findByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening), Ada$/ }),
    ).toBeInTheDocument();
    expect(screen.getByText('Here’s what’s on at GCCC Ojodu.')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Your units' })).toHaveTextContent('Follow-up (Member)');
    expect(screen.getByRole('region', { name: 'Your follow-up list' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Can sign in' })).not.toBeInTheDocument();
    expect(askedForCounts).toBe(false);
  });

  test('someone outside Follow-up (an usher) gets a greeting and their units, and no follow-up list (ADR 0022)', async () => {
    let askedForPeople = false;
    server.use(
      http.post(`${API}/people/search`, () => {
        askedForPeople = true;
        return HttpResponse.json({ message: 'Forbidden.', code: 'forbidden' }, { status: 403 });
      }),
    );
    openHomeAs(anUsher());

    expect(
      await screen.findByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening), Ada$/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Your units' })).toHaveTextContent('Ushering (Member)');
    expect(screen.queryByRole('region', { name: 'Your follow-up list' })).not.toBeInTheDocument();
    expect(askedForPeople).toBe(false);
  });

  test('after choosing a password, a first timer’s Home shows their details and where to change the password (phase B)', async () => {
    let askedForPeople = false;
    server.use(
      http.post(`${API}/people/search`, () => {
        askedForPeople = true;
        return HttpResponse.json({ message: 'Forbidden.', code: 'forbidden' }, { status: 403 });
      }),
    );
    openHomeAs(aSignedInPerson('first_timer', { account: { birthday: { day: 4, month: 7 } } }));

    expect(
      await screen.findByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening), Ada$/ }),
    ).toBeInTheDocument();
    const details = screen.getByRole('region', { name: 'Your details' });
    expect(details).toHaveTextContent('Ada Obi');
    expect(details).toHaveTextContent('ada@example.com');
    expect(details).toHaveTextContent('0803 123 4567');
    expect(details).toHaveTextContent('4 July');
    expect(details).toHaveTextContent('First timer');
    expect(within(details).getByRole('link', { name: 'Update your details' })).toHaveAttribute(
      'href',
      '/dashboard/profile',
    );
    const signingIn = screen.getByRole('region', { name: 'Signing in' });
    expect(signingIn).toHaveTextContent(
      'You sign in with your email, ada@example.com, and your own password.',
    );
    expect(within(signingIn).getByRole('link', { name: 'Change password' })).toHaveAttribute(
      'href',
      '/dashboard/profile',
    );
    expect(screen.queryByRole('region', { name: 'Your units' })).not.toBeInTheDocument();
    expect(askedForPeople).toBe(false);
  });

  test('a plain member’s Home says Member (phase B)', async () => {
    openHomeAs(aSignedInPerson('member'));

    expect(await screen.findByRole('region', { name: 'Your details' })).toHaveTextContent('Member');
  });

  test('a worker sees how many people are assigned to them and the latest five', async () => {
    const queries = [];
    const people = ['Ada Okafor', 'Bola Ade', 'Chidi Eze', 'Dayo Ola', 'Efe Uche'].map((name, index) =>
      aPersonRow({ id: `P${index + 1}`, name }),
    );
    server.use(
      http.post(`${API}/people/search`, async ({ request }) => {
        queries.push(await request.json());
        return HttpResponse.json(paginated(people, { total: 12, per_page: 5, last_page: 3 }));
      }),
    );
    openHome('worker');

    const panel = await screen.findByRole('region', { name: 'Your follow-up list' });
    expect(await within(panel).findByText('12 first timers assigned to you')).toBeInTheDocument();
    expect(
      within(within(panel).getByRole('list'))
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Ada Okafor', 'Bola Ade', 'Chidi Eze', 'Dayo Ola', 'Efe Uche']);
    expect(within(panel).getByRole('link', { name: 'Ada Okafor' })).toHaveAttribute(
      'href',
      '/dashboard/first-timers/P1',
    );
    // The list is the first timers they follow up, on First timers (phase O).
    expect(within(panel).getByRole('link', { name: 'See all' })).toHaveAttribute(
      'href',
      '/dashboard/first-timers?assigned_to=me',
    );
    expect(queries.find((query) => !query.filter.welcome)).toEqual({
      filter: { membership: 'first_timer', assigned_to: 'me', status: 'open' },
      sort: '-assigned_at',
      per_page: 5,
    });
  });

  test('a worker with no one assigned is told so', async () => {
    openHome('worker');

    const panel = await screen.findByRole('region', { name: 'Your follow-up list' });
    expect(
      await within(panel).findByText('No first timers are assigned to you yet. Those you add or are given show here.'),
    ).toBeInTheDocument();
  });

  test('someone in no unit is told who adds them', async () => {
    openHome('worker');

    const units = await screen.findByRole('region', { name: 'Your units' });
    expect(units).toHaveTextContent('Not in a unit yet. Your unit leaders add you.');
  });
});

describe('the member’s first timers not welcomed yet (2E, ADR 0023)', () => {
  test('counts theirs, linking to them on Follow-up', async () => {
    server.use(
      http.post(`${API}/people/search`, async ({ request }) => {
        const { filter } = await request.json();
        return filter.welcome === 'waiting'
          ? HttpResponse.json(paginated([aPersonRow()], { total: 2, per_page: 1, last_page: 2 }))
          : HttpResponse.json(paginated([aPersonRow()], { total: 6, per_page: 5 }));
      }),
    );
    openHome('worker');

    const panel = await screen.findByRole('region', { name: 'Your follow-up list' });
    expect(await within(panel).findByRole('link', { name: '2 not welcomed yet' })).toHaveAttribute(
      'href',
      '/dashboard/first-timers?assigned_to=me&welcome=waiting',
    );
  });

  test('says nothing when all theirs are welcomed', async () => {
    server.use(
      http.post(`${API}/people/search`, () =>
        HttpResponse.json(paginated([aPersonRow()], { total: 1, per_page: 5 })),
      ),
    );
    server.use(
      http.post(`${API}/people/search`, async ({ request }) => {
        const { filter } = await request.json();
        return HttpResponse.json(
          paginated(filter.welcome ? [] : [aPersonRow()], { total: filter.welcome ? 0 : 1, per_page: 5 }),
        );
      }),
    );
    openHome('worker');

    const panel = await screen.findByRole('region', { name: 'Your follow-up list' });
    expect(await within(panel).findByText('1 first timer assigned to you')).toBeInTheDocument();
    expect(within(panel).queryByText(/not welcomed yet/)).not.toBeInTheDocument();
  });
});

describe('each Home’s own panels (phase F)', () => {
  const regions = () =>
    screen
      .getAllByRole('region')
      .map(
        (region) =>
          region.getAttribute('aria-labelledby') && within(region).getAllByRole('heading')[0].textContent,
      );

  test('gives a first timer, a plain member and a Glory Team member their panels', async () => {
    const firstTimer = openHomeAs(aSignedInPerson('first_timer'));
    await screen.findByRole('region', { name: 'Your journey' });
    expect(screen.getByText('We’re glad you came to GCCC Ojodu.')).toBeInTheDocument();
    expect(regions()).toEqual(expect.arrayContaining(['Your journey', 'Next service', 'Your details']));
    expect(screen.queryByRole('region', { name: 'Your attendance' })).not.toBeInTheDocument();
    firstTimer.unmount();

    const member = openHomeAs(aSignedInPerson('member'));
    await screen.findByRole('region', { name: 'Next service' });
    expect(regions()).toEqual(expect.arrayContaining(['Next service', 'Your details']));
    // Attendance is counted, not marked name by name (phase O): no one has their own.
    expect(screen.queryByRole('region', { name: 'Your attendance' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Your journey' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Birthdays this month' })).not.toBeInTheDocument();
    member.unmount();

    openHomeAs(anUsher());
    await screen.findByRole('region', { name: 'Birthdays this month' });
    expect(regions()).toEqual(
      expect.arrayContaining(['Your units', 'Next service', 'Birthdays this month']),
    );
  });

  test('the follow-up list names each stage in the church’s words (phase M)', async () => {
    server.use(http.get(`${API}/follow-up/statuses`, () => HttpResponse.json({ data: someFollowUpStatuses({ stages: { contact_made: { label: 'Reached' }, second_timer: { label: 'Returning guest' }, not_contacted: { label: 'Waiting for a call' } }, reasons: [{ key: 'moved_away', label: 'Relocated' }] }) })));
    server.use(
      http.post(`${API}/people/search`, () =>
        HttpResponse.json(paginated([aPersonRow({ id: 'P1', name: 'Ada Okafor', journey_status: 'second_timer', visit_due_on: null })])),
      ),
    );
    openHome('worker');

    const panel = await screen.findByRole('region', { name: 'Your follow-up list' });
    const [ada] = within(await within(panel).findByRole('list')).getAllByRole('listitem');
    await waitFor(() => expect(ada).toHaveTextContent('Returning guest'));
  });

  test('the follow-up list shows each person’s status and visit due', async () => {
    server.use(
      http.post(`${API}/people/search`, () =>
        HttpResponse.json(
          paginated([
            aPersonRow({
              id: 'P1',
              name: 'Ada Okafor',
              journey_status: 'second_timer',
              visit_due_on: '2026-12-20',
            }),
            aPersonRow({
              id: 'P2',
              name: 'Bola Ade',
              journey_status: null,
              visit_due_on: null,
            }),
          ]),
        ),
      ),
    );
    openHome('worker');

    const panel = await screen.findByRole('region', { name: 'Your follow-up list' });
    const [ada, bola] = within(await within(panel).findByRole('list')).getAllByRole('listitem');
    expect(ada).toHaveTextContent('Second timer');
    expect(ada).toHaveTextContent('Visit due Sun 20 Dec');
    // Only first timers are on it (phase O); one with no status yet reads as a first timer.
    expect(bola).toHaveTextContent('First timer');
    expect(bola).not.toHaveTextContent('Visit due');
  });
});

describe('the leaders’ and super admin’s Home (phase F)', () => {
  const headings = () =>
    within(screen.getByRole('main'))
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent);

  test('adds first timers, members and, for admins, units to the church’s numbers', async () => {
    serveLeaderHome();
    const leader = openHomeAs(aFollowUpLeader());
    await within(await screen.findByRole('main')).findByRole('link', { name: 'First timers' });
    expect(tile('First timers')).toHaveTextContent('31');
    expect(within(screen.getByRole('main')).getByRole('link', { name: 'First timers' })).toHaveAttribute(
      'href',
      '/dashboard/first-timers',
    );
    expect(tile('Members')).toHaveTextContent('240');
    expect(within(screen.getByRole('main')).getByRole('link', { name: 'Members' })).toHaveAttribute(
      'href',
      '/dashboard/members',
    );
    expect(within(screen.getByRole('main')).queryByRole('link', { name: 'Units' })).not.toBeInTheDocument();
    leader.unmount();

    openHome('admin');
    await within(await screen.findByRole('main')).findByRole('link', { name: 'Units' });
    expect(tile('Units')).toHaveTextContent('6');
  });

  test('gives a Follow-up leader, an admin and a super admin their panels, in order', async () => {
    serveLeaderHome();
    const leader = openHomeAs(aFollowUpLeader());
    await screen.findByRole('region', { name: 'Follow-up' });
    expect(headings()).toEqual(
      expect.arrayContaining([
        'Follow-up',
        'Attendance',
        'Your units',
        'Birthdays this month',
      ]),
    );
    expect(headings()).not.toContain('Your attendance');
    expect(headings()).not.toContain('Run the church');
    expect(headings()).not.toContain('Email health');
    leader.unmount();

    const admin = openHome('admin');
    await screen.findByRole('region', { name: 'Run the church' });
    expect(headings()).not.toContain('Email health');
    admin.unmount();

    openHome('super_admin');
    await screen.findByRole('region', { name: 'Email health' });
    const order = headings();
    expect(order.indexOf('Follow-up')).toBeLessThan(order.indexOf('Attendance'));
    // Phase G: the 12 weeks' trends come after the attendance (phase O: its latest numbers).
    expect(order.indexOf('Attendance')).toBeLessThan(order.indexOf('Trends'));
    expect(order.indexOf('Trends')).toBeLessThan(order.indexOf('Run the church'));
    expect(order.indexOf('Run the church')).toBeLessThan(order.indexOf('Email health'));
    expect(order.indexOf('Email health')).toBeLessThan(order.indexOf('Your units'));
  });
});

describe('the follow-up list while it loads (phase F final review)', () => {
  test('mirrors its two-line rows: each name over its status', async () => {
    server.use(http.post(`${API}/people/search`, () => new Promise(() => {})));
    openHome('worker');

    const panel = await screen.findByRole('region', { name: 'Your follow-up list' });
    const rows = panel.querySelectorAll('[data-skeleton-person]');
    expect(rows).toHaveLength(3);
    for (const row of rows) expect(row.children).toHaveLength(2);
  });
});

describe('Reach out (phase I: the forms on every dashboard)', () => {
  const FORM_LINKS = [
    ['Ask a question', '/forms?tab=question'],
    ['Send a prayer request', '/forms?tab=prayer'],
    ['Share a testimony', '/forms?tab=testimony'],
  ];

  test.each([
    ['a first timer', () => aSignedInPerson('first_timer')],
    ['a plain member', () => aSignedInPerson('member')],
    ['a Glory Team member outside Follow-up', () => anUsher()],
    ['a Follow-up member', () => aMe('worker')],
    ['a Follow-up leader', () => aFollowUpLeader()],
    ['an admin', () => aMe('admin')],
    ['a super admin', () => aMe('super_admin')],
  ])('%s can open each form from Home', async (_, me) => {
    renderWithApp({ route: '/dashboard', session: aSession(), me: me() });

    const panel = await screen.findByRole('region', { name: 'Reach out' }, { timeout: 10_000 });
    expect(within(panel).getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual(FORM_LINKS);
  });

  test.each([
    ['a first timer', () => aSignedInPerson('first_timer')],
    ['a plain member', () => aSignedInPerson('member')],
    ['a Follow-up member', () => aMe('worker')],
    ['an admin', () => aMe('admin')],
  ])('%s sees what’s coming up, with the way to every event', async (_, me) => {
    server.use(http.get(`${API}/events`, () => HttpResponse.json(paginated([anEventCard()]))));
    renderWithApp({ route: '/dashboard', session: aSession(), me: me() });

    const panel = await screen.findByRole('region', { name: 'Upcoming events' }, { timeout: 10_000 });
    expect(await within(panel).findByRole('link', { name: 'Carol Night' })).toHaveAttribute('href', '/dashboard/events/01JEVENT000000000000000001');
    expect(within(panel).getByRole('link', { name: 'All events' })).toHaveAttribute('href', '/dashboard/events');
  });
});

describe('the verse of the day (phase M: on every Home)', () => {
  test.each([
    ['a first timer', () => aSignedInPerson('first_timer')],
    ['a plain member', () => aSignedInPerson('member')],
    ['a Glory Team member outside Follow-up', () => anUsher()],
    ['a Follow-up leader', () => aFollowUpLeader()],
    ['an admin', () => aMe('admin')],
    ['a super admin', () => aMe('super_admin')],
  ])('%s reads the day’s verse just under the greeting', async (_, me) => {
    renderWithApp({ route: '/dashboard', session: aSession(), me: me() });

    const panel = await screen.findByRole('region', { name: 'Verse of the day' }, { timeout: 10_000 });
    expect(await within(panel).findByText('This is the day which the LORD hath made; we will rejoice and be glad in it.')).toBeInTheDocument();
    const greeting = screen.getByRole('heading', { level: 1 });
    const second = (greeting.closest('[data-home-top]') ?? greeting.parentElement).querySelector('section');
    expect(second).toBe(panel);
  });
});

describe('the sermons row (phase M: on every Home, when there are sermons)', () => {
  test.each([
    ['a first timer', () => aSignedInPerson('first_timer')],
    ['a plain member', () => aSignedInPerson('member')],
    ['a Glory Team member outside Follow-up', () => anUsher()],
    ['an admin', () => aMe('admin')],
  ])('%s sees the newest sermons', async (_, me) => {
    server.use(http.get(`${API}/public/sermons`, () => HttpResponse.json(paginated([aSermonCard()]))));
    renderWithApp({ route: '/dashboard', session: aSession(), me: me() });

    const panel = await screen.findByRole('region', { name: 'Sermons' }, { timeout: 10_000 });
    expect(await within(panel).findByRole('link', { name: 'Grace upon grace' })).toHaveAttribute('href', '/sermons/graceUpon01');
  });
});
