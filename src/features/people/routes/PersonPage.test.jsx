import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { aMe, aMeAs, aPerson, aService, aTimelineEntry, aUnit, aVisit, aWelcome, paginated } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const ID = aPerson().id;

/** Serves the person and their timeline (one page unless `timeline` says otherwise). */
const servePerson = ({
  person = () => HttpResponse.json({ data: aPerson() }),
  timeline = () => HttpResponse.json({ data: [aTimelineEntry()], links: {}, meta: { next_cursor: null } }),
} = {}) =>
  server.use(
    http.get(`${API}/people/${ID}`, person),
    http.get(`${API}/people/${ID}/timeline`, ({ request }) =>
      timeline(new URL(request.url).searchParams.get('cursor')),
    ),
  );

const open = (role = 'worker', route = `/dashboard/first-timers/${ID}`) =>
  renderWithApp({ route, session: aSession(), me: aMe(role) });

/** A member's page is under Members (phase O). */
const openMember = (role = 'worker') => open(role, `/dashboard/members/${ID}`);

describe('PersonPage', () => {
  afterEach(() => vi.useRealTimers());

  test('shows the header, details and timeline', async () => {
    servePerson();
    open();

    expect(await screen.findByRole('heading', { level: 1, name: 'Ada Okafor' })).toBeInTheDocument();
    const banner = screen.getByRole('region', { name: 'Ada Okafor' });
    expect(banner).toHaveTextContent('Not contacted');
    expect(banner).toHaveTextContent('Tunde Adebayo');
    expect(banner).not.toHaveTextContent('Team');
    expect(banner).toHaveTextContent('Evangelism');
    expect(banner).toHaveTextContent('17 Nov 2026');
    const about = screen.getByRole('region', { name: 'About' });
    expect(about).toHaveTextContent('Bodija market');
    expect(about).toHaveTextContent('Date reached17 Nov 2026');
    expect(about).toHaveTextContent('Agreed to be contacted, recorded by Tunde Adebayo on 17 Nov 2026');
    // The loading skeleton's four About rows are a first timer's (owner rule, 2026-12-03).
    expect(about.querySelectorAll('dt')).toHaveLength(4);
    // Every card's title is a heading under the name.
    for (const title of ['About', 'Journey', 'Contact', 'Address']) {
      expect(screen.getByRole('heading', { level: 2, name: title })).toBeInTheDocument();
    }
    expect(screen.getByRole('region', { name: 'Contact' })).toHaveTextContent('0803 123 4567');
    expect(screen.getByRole('region', { name: 'Address' })).toHaveTextContent('12 Bodija Road');

    const timeline = screen.getByRole('region', { name: 'Timeline' });
    expect(await within(timeline).findByText('Added by Tunde Adebayo (evangelism).')).toBeInTheDocument();
  });

  test('someone brought over from the old website is not said to have agreed to anything (phase Q item 5)', async () => {
    servePerson({
      person: () =>
        HttpResponse.json({
          data: aPerson({ consent: { method: 'old_site', at: '2026-04-05T10:00:00Z', recorded_by: null } }),
        }),
    });
    open();

    const about = await screen.findByRole('region', { name: 'About' });
    expect(about).toHaveTextContent('Gave their details on the old website on 5 Apr 2026');
    expect(about).not.toHaveTextContent('Agreed');
  });

  test('a member’s page shows no journey status or how they came in, and says they can sign in (phase B)', async () => {
    servePerson({
      person: () =>
        HttpResponse.json({
          data: aPerson({
            membership: 'member',
            glory_team: true,
            has_account: true,
            journey_status: null,
            source: null,
            reached_on: null,
            reached_place: null,
            added_by: null,
            assigned_to: null,
          }),
        }),
    });
    openMember();

    const banner = await screen.findByRole('region', { name: 'Ada Okafor' });
    expect(banner).toHaveTextContent('Glory Team');
    expect(banner).toHaveTextContent('Can sign in');
    expect(banner).not.toHaveTextContent('How they came in');
    expect(banner).toHaveTextContent('Nobody yet');
    const about = screen.getByRole('region', { name: 'About' });
    expect(about).not.toHaveTextContent('Date reached');
    expect(about).not.toHaveTextContent('first-timer form');
    expect(about).toHaveTextContent('Added on17 Nov 2026');
    expect(screen.queryByRole('region', { name: 'Journey' })).not.toBeInTheDocument();
  });

  test('a member with no phone has their page, with no WhatsApp or Call (phase B)', async () => {
    servePerson({
      person: () =>
        HttpResponse.json({
          data: aPerson({ membership: 'member', phone: null, whatsapp: null, journey_status: null, source: null, reached_on: null, assigned_to: null }),
        }),
    });
    openMember('admin');

    expect(await screen.findByRole('heading', { level: 1, name: 'Ada Okafor' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Contact' })).toHaveTextContent('Not given');
    const actions = screen.getByRole('group', { name: 'Actions' });
    expect(within(actions).queryByRole('link', { name: /WhatsApp/ })).not.toBeInTheDocument();
    expect(within(actions).queryByRole('link', { name: /Call/ })).not.toBeInTheDocument();
  });

  test('with only a WhatsApp number, offers WhatsApp but not Call (phase B)', async () => {
    servePerson({
      person: () => HttpResponse.json({ data: aPerson({ membership: 'member', phone: null, whatsapp: '+2348090000003', journey_status: null, source: null }) }),
    });
    openMember('admin');

    expect(await screen.findByRole('link', { name: /WhatsApp/ })).toHaveAttribute('href', 'https://wa.me/2348090000003');
    expect(screen.queryByRole('link', { name: /^Call\b/ })).not.toBeInTheDocument();
  });

  test('shows the email and the whole address with the nearest landmark', async () => {
    servePerson({
      person: () =>
        HttpResponse.json({ data: aPerson({ email: 'ada@example.com', landmark: 'Opposite the mosque' }) }),
    });
    open();

    const contact = await screen.findByRole('region', { name: 'Contact' });
    expect(within(contact).getByRole('link', { name: 'ada@example.com' })).toHaveAttribute(
      'href',
      'mailto:ada@example.com',
    );
    const address = screen.getByRole('region', { name: 'Address' });
    expect(address).toHaveTextContent('12 Bodija Road');
    expect(address).toHaveTextContent('Bodija, Ibadan, Oyo');
    expect(address).toHaveTextContent('Opposite the mosque');
  });

  test('links WhatsApp to the WhatsApp number and Call to the phone', async () => {
    servePerson({ person: () => HttpResponse.json({ data: aPerson({ whatsapp: '+2348090000003' }) }) });
    open();

    expect(await screen.findByRole('link', { name: /WhatsApp/ })).toHaveAttribute(
      'href',
      'https://wa.me/2348090000003',
    );
    expect(screen.getByRole('link', { name: /Call/ })).toHaveAttribute('href', 'tel:+2348031234567');
  });

  test('falls back to the phone for WhatsApp', async () => {
    servePerson();
    open();

    expect(await screen.findByRole('link', { name: /WhatsApp/ })).toHaveAttribute(
      'href',
      'https://wa.me/2348031234567',
    );
  });

  test('hides WhatsApp and Call for someone who declined follow-up (phase C)', async () => {
    servePerson({
      person: () =>
        HttpResponse.json({
          data: aPerson({ stop_status: 'declined_follow_up', stopped_at: '2026-11-20T10:00:00Z' }),
        }),
    });
    open();

    const about = await screen.findByRole('region', { name: 'About' });
    expect(about).toHaveTextContent(
      'They declined follow-up on 20 Nov 2026. Their follow-up can be resumed if they agree to be contacted again.',
    );
    expect(screen.queryByRole('link', { name: /WhatsApp/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Call/ })).not.toBeInTheDocument();
  });

  test('shows their birthday in the banner, or that it wasn’t given (2F item 5)', async () => {
    servePerson({ person: () => HttpResponse.json({ data: aPerson({ birthday: { day: 7, month: 3 } }) }) });
    const { unmount } = open();

    expect(await screen.findByRole('region', { name: 'Ada Okafor' })).toHaveTextContent('Birthday7 March');
    unmount();

    servePerson();
    open();
    expect(await screen.findByRole('region', { name: 'Ada Okafor' })).toHaveTextContent('BirthdayNot given');
  });

  test('on their birthday, says how they were greeted that day (round C2, spec 18.6)', async () => {
    servePerson({
      person: () =>
        HttpResponse.json({
          data: aPerson({
            birthday: { day: 7, month: 3 },
            birthday_greeting: { channel: 'email', automatic: true, by: null, sent_at: '2026-03-07T11:00:00Z' },
          }),
        }),
    });
    const { unmount } = open();

    expect(await screen.findByRole('region', { name: 'Ada Okafor' })).toHaveTextContent('Birthday7 MarchBirthday email sent automatically at 12:00 pm');
    unmount();

    servePerson({
      person: () =>
        HttpResponse.json({
          data: aPerson({
            birthday: { day: 7, month: 3 },
            birthday_greeting: { channel: 'whatsapp', automatic: false, by: { id: 'U9', name: 'Wale Bello' }, sent_at: '2026-03-07T13:00:00Z' },
          }),
        }),
    });
    open();
    expect(await screen.findByRole('region', { name: 'Ada Okafor' })).toHaveTextContent('Birthday7 MarchGreeted by WhatsApp by Wale Bello at 2:00 pm');
  });

  test('shows the stop status of someone stopped (phase C)', async () => {
    servePerson({
      person: () =>
        HttpResponse.json({
          data: aPerson({ stop_status: 'moved_away', stopped_at: '2026-11-20T10:00:00Z' }),
        }),
    });
    open();

    expect(await screen.findByRole('region', { name: 'Ada Okafor' })).toHaveTextContent('Moved away');
  });

  test('a form first timer’s date of visit shows once, as the Journey’s first visit (design A)', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-07T09:00:00Z'), toFake: ['Date'] });
    servePerson({
      person: () =>
        HttpResponse.json({
          data: aPerson({
            source: 'form',
            reached_place: null,
            reached_on: '2026-12-06',
            first_visit_on: '2026-12-06',
            visit_due_on: '2026-12-20',
            added_by: null,
          }),
        }),
    });
    open();

    const journey = await screen.findByRole('region', { name: 'Journey' });
    expect(journey).toHaveTextContent('First visit6 Dec 2026');
    expect(journey).toHaveTextContent('Two-week visitDue by 20 Dec 2026');
    const about = screen.getByRole('region', { name: 'About' });
    expect(about).not.toHaveTextContent('Date of visit');
    expect(about).not.toHaveTextContent('First visit');
    expect(about).toHaveTextContent('Added byThe first-timer form');
    expect(screen.getByRole('region', { name: 'Ada Okafor' })).toHaveTextContent('How they came inFirst-timer form');
  });

  test('flags a new member, and says since when they’re a member (phase C; round C2)', async () => {
    const member = {
      membership: 'member',
      journey_status: null,
      source: null,
      reached_on: null,
      reached_place: null,
      member_since: '2026-12-01',
    };
    servePerson({ person: () => HttpResponse.json({ data: aPerson({ ...member, new_member: true }) }) });
    const first = openMember();

    let banner = await screen.findByRole('region', { name: 'Ada Okafor' });
    expect(banner).toHaveTextContent('New member');
    expect(banner).toHaveTextContent('Member since1 Dec 2026');
    first.unmount();

    servePerson({ person: () => HttpResponse.json({ data: aPerson({ ...member, new_member: false }) }) });
    openMember();
    banner = await screen.findByRole('region', { name: 'Ada Okafor' });
    expect(banner).toHaveTextContent('Member since1 Dec 2026');
    expect(banner).not.toHaveTextContent('New member');
  });

  test('says since when someone is stopped, and when they’re back around (phase C)', async () => {
    servePerson({
      person: () =>
        HttpResponse.json({
          data: aPerson({
            stop_status: 'currently_travelling',
            stopped_at: '2026-11-20T10:00:00Z',
            back_around_on: '2027-01-10',
          }),
        }),
    });
    open();

    expect(await screen.findByRole('region', { name: 'Ada Okafor' })).toHaveTextContent('Currently travelling');
    const about = screen.getByRole('region', { name: 'About' });
    expect(about).toHaveTextContent('Stopped since20 Nov 2026');
    expect(about).toHaveTextContent('Back around10 Jan 2027');
  });

  test('loads older timeline entries', async () => {
    servePerson({
      timeline: (cursor) =>
        HttpResponse.json(
          cursor === 'older'
            ? {
                data: [aTimelineEntry({ id: 'E2', kind: 'stopped', details: { status: 'not_reachable', back_around_on: null } })],
                links: {},
                meta: { next_cursor: null },
              }
            : { data: [aTimelineEntry({ id: 'E1' })], links: {}, meta: { next_cursor: 'older' } },
        ),
    });
    const { user } = open();

    const timeline = await screen.findByRole('region', { name: 'Timeline' });
    await user.click(await within(timeline).findByRole('button', { name: 'Show older' }));

    expect(await within(timeline).findByText('Tunde Adebayo marked them “Not reachable”.')).toBeInTheDocument();
    expect(within(timeline).queryByRole('button', { name: 'Show older' })).not.toBeInTheDocument();
  });

  test('shows the note under an entry', async () => {
    servePerson({
      timeline: () =>
        HttpResponse.json({
          data: [aTimelineEntry({ note: 'Prefers calls after 5pm' })],
          links: {},
          meta: { next_cursor: null },
        }),
    });
    open();

    expect(await screen.findByText('Prefers calls after 5pm')).toBeInTheDocument();
  });

  test('marks each kind of entry with its own icon, and words feedback with who wrote it (2C items 13 and 17)', async () => {
    servePerson({
      timeline: () =>
        HttpResponse.json({
          data: [
            aTimelineEntry({
              id: 'E2',
              kind: 'feedback',
              details: {},
              note: 'Called her. She will come on Sunday.',
            }),
            aTimelineEntry({ id: 'E1' }),
          ],
          links: {},
          meta: { next_cursor: null },
        }),
    });
    open();

    const timeline = await screen.findByRole('region', { name: 'Timeline' });
    const [feedback, created] = await within(timeline).findAllByRole('listitem');
    expect(feedback).toHaveAttribute('data-kind', 'feedback');
    expect(feedback).toHaveTextContent('Feedback from Tunde Adebayo.');
    expect(
      within(feedback).getByText('Called her. She will come on Sunday.').closest('blockquote'),
    ).not.toBeNull();
    expect(created).toHaveAttribute('data-kind', 'created');
    expect(feedback.querySelector('svg')).not.toBeNull();
  });

  test('explains a person who is gone or not shared', async () => {
    servePerson({
      person: () => HttpResponse.json({ message: 'Not found.', code: 'not_found' }, { status: 404 }),
    });
    open();

    expect(await screen.findByRole('heading', { level: 1, name: 'Person not found' })).toBeInTheDocument();
    expect(
      screen.getByText('They may have been deleted, or they aren’t shared with you.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to First timers' })).toHaveAttribute('href', '/dashboard/first-timers');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Person not found' }).closest('[data-not-found]'),
    ).toHaveClass('mx-auto', 'text-center');
  });

  test('the loading skeleton has the page’s shape', async () => {
    servePerson({ person: () => new Promise(() => {}) });
    open();

    expect(await screen.findByRole('heading', { level: 1, name: 'Person' })).toBeInTheDocument();
    // The banner (design A): the face, the kind, the action bar's buttons and the four facts' known terms.
    const banner = document.querySelector('[data-skeleton-banner]');
    expect(banner.querySelector('[data-skeleton-photo] .size-24.rounded-full')).not.toBeNull();
    expect(banner).toHaveTextContent('First timer');
    // Record what happened, WhatsApp, Call, Message, Edit and More: a first timer always has a phone.
    expect(banner.querySelector('[data-banner-actions]').children).toHaveLength(6);
    const facts = banner.querySelectorAll('dt');
    expect([...facts].map((fact) => fact.textContent)).toEqual(['Follows them up', 'How they came in', 'Added on', 'Birthday']);
    // The cards' InfoRows and the record box over the timeline (owner rule, 2026-12-03).
    const card = (title) =>
      screen.getByText(title, { selector: '[aria-hidden="true"] *' }).closest('section');
    expect(card('About').querySelectorAll('[data-skeleton-row]')).toHaveLength(4);
    expect(card('About').querySelector('[data-skeleton-row] .size-8.rounded-inner')).not.toBeNull();
    expect(card('Journey').querySelectorAll('[data-skeleton-stage]')).toHaveLength(7);
    expect(card('Contact').querySelectorAll('[data-skeleton-row]')).toHaveLength(3);
    expect(card('Address').querySelectorAll('[data-skeleton-row]')).toHaveLength(2);
    expect(card('Timeline').querySelector('[data-skeleton-record]')).not.toBeNull();
    // The Booked card (round 3A): its Book button and one booking's two lines and three actions.
    expect(card('Booked').querySelectorAll('[data-skeleton-booking]')).toHaveLength(1);
    expect(card('Booked').querySelectorAll('[data-skeleton-booking-action]')).toHaveLength(3);
    // A first timer's visits (phase O): its button, the count over its bar, and three visits.
    expect(card('Visits').querySelectorAll('[data-skeleton-visit]')).toHaveLength(3);
    expect(card('Visits').querySelector('[data-skeleton-meter]')).not.toBeNull();
    // Each card's title is the loaded card's heading, by its round icon (design A).
    for (const title of ['About', 'Journey', 'Booked', 'Visits', 'Contact', 'Address', 'Timeline']) {
      expect(card(title).querySelector('h2')).toHaveTextContent(title);
    }
    expect(screen.queryByText('Units', { selector: '[aria-hidden="true"] *' })).not.toBeInTheDocument();
  });

  test('under Members, the loading skeleton has a member’s cards: units, not visits (phase O)', async () => {
    servePerson({ person: () => new Promise(() => {}) });
    openMember();

    expect(await screen.findByRole('heading', { level: 1, name: 'Person' })).toBeInTheDocument();
    const card = (title) =>
      screen.getByText(title, { selector: '[aria-hidden="true"] *' }).closest('section');
    expect(card('Units').querySelectorAll('[data-skeleton-row]')).toHaveLength(2);
    expect(card('About').querySelectorAll('[data-skeleton-row]')).toHaveLength(3);
    expect(screen.queryByText('Visits', { selector: '[aria-hidden="true"] *' })).not.toBeInTheDocument();
    expect(screen.queryByText('Journey', { selector: '[aria-hidden="true"] *' })).not.toBeInTheDocument();
    const facts = document.querySelectorAll('[data-skeleton-banner] dt');
    expect([...facts].map((fact) => fact.textContent)).toEqual(['Follows them up', 'Member since', 'Units', 'Birthday']);
    expect(document.querySelector('[data-skeleton-banner]')).toHaveTextContent('Member');
    expect(screen.getByRole('link', { name: 'Back to Members' })).toHaveAttribute('href', '/dashboard/members');
  });
});

const A_MEMBER = {
  membership: 'member',
  glory_team: true,
  has_account: true,
  journey_status: null,
  source: null,
  reached_on: null,
  reached_place: null,
  member_since: '2025-03-02',
};

describe('a person’s address (phase O)', () => {
  test('a member opened at a first-timer address moves to Members, keeping the query', async () => {
    servePerson({ person: () => HttpResponse.json({ data: aPerson(A_MEMBER) }) });
    const { router } = open('worker', `/dashboard/first-timers/${ID}?from=bell`);

    await waitFor(() => expect(router.state.location.pathname).toBe(`/dashboard/members/${ID}`));
    expect(router.state.location.search).toBe('?from=bell');
    expect(await screen.findByRole('link', { name: 'Back to Members' })).toHaveAttribute('href', '/dashboard/members');
  });

  test('a first timer opened at a member address moves to First timers', async () => {
    servePerson();
    const { router } = openMember();

    await waitFor(() => expect(router.state.location.pathname).toBe(`/dashboard/first-timers/${ID}`));
    expect(await screen.findByRole('link', { name: 'Back to First timers' })).toHaveAttribute(
      'href',
      '/dashboard/first-timers',
    );
  });

  test('someone not found under Members goes back to Members', async () => {
    servePerson({ person: () => HttpResponse.json({ message: 'Not found.', code: 'not_found' }, { status: 404 }) });
    openMember();

    expect(await screen.findByRole('heading', { level: 1, name: 'Person not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Members' })).toHaveAttribute('href', '/dashboard/members');
  });
});

describe('a first timer’s visits (phase O)', () => {
  const TWO_VISITS = [
    aVisit(),
    aVisit({
      id: '01JVISIT000000000000000000',
      service: { id: '01JSERVICETUESDAY000000000', name: 'Tuesday service' },
      held_on: '2026-12-01',
      first: true,
      recorded_by: { id: 'U9', name: 'Wale Bello' },
    }),
  ];
  const withVisits = (overrides = {}) =>
    aPerson({
      journey_status: 'second_timer',
      first_visit_on: '2026-12-01',
      visit_count: 2,
      visits: TWO_VISITS,
      can: { ...aPerson().can, record_visit: true },
      ...overrides,
    });

  test('the Visits card counts toward five, with a bar (design A)', async () => {
    servePerson({ person: () => HttpResponse.json({ data: withVisits() }) });
    open();

    const card = await screen.findByRole('region', { name: 'Visits' });
    expect(card).toHaveTextContent('2 of 5 visits');
    expect(card).toHaveTextContent('The fifth visit makes them a member.');
    expect(card.querySelectorAll('[data-segment]')).toHaveLength(5);
    expect(card.querySelectorAll('[data-filled]')).toHaveLength(2);
    for (const segment of card.querySelectorAll('[data-filled]')) expect(segment).toHaveClass('bg-success-solid');
  });

  test('each of a first timer’s cards has its title as a heading by its icon (design A)', async () => {
    servePerson({ person: () => HttpResponse.json({ data: aPerson({ first_timer: aPerson().first_timer ?? {} }) }) });
    open();

    await screen.findByRole('region', { name: 'Timeline' });
    for (const title of ['About', 'Journey', 'Booked', 'Visits', 'Contact', 'Address', 'First-timer answers', 'Timeline']) {
      const heading = screen.getByRole('heading', { level: 2, name: title });
      expect(heading.closest('section').querySelector('.rounded-full svg')).not.toBeNull();
    }
    expect(screen.getByRole('region', { name: 'Timeline' })).toHaveTextContent('Everything that happened, newest first.');
  });

  test('lists each visit with its service, day and who recorded it, newest first', async () => {
    servePerson({ person: () => HttpResponse.json({ data: withVisits() }) });
    open();

    const card = await screen.findByRole('region', { name: 'Visits' });
    expect(card).toHaveTextContent('2 of 5');
    const [latest, first] = within(card).getAllByRole('listitem');
    expect(latest).toHaveTextContent('Sunday service');
    expect(latest).toHaveTextContent('Sun 6 Dec 2026');
    expect(latest).toHaveTextContent('Recorded by Tunde Adebayo');
    expect(first).toHaveTextContent('Tuesday service');
    expect(first).toHaveTextContent('First visit');
    expect(within(card).getByRole('button', { name: 'Record a visit' })).toBeInTheDocument();
  });

  test('says when no visit is recorded, and offers nothing to someone who may not record one', async () => {
    servePerson();
    open();

    const card = await screen.findByRole('region', { name: 'Visits' });
    expect(card).toHaveTextContent('No visits recorded yet.');
    expect(within(card).queryByRole('button', { name: 'Record a visit' })).not.toBeInTheDocument();
  });

  test('records a visit: the service and its day, then the page shows the visit', async () => {
    let body;
    servePerson({ person: () => HttpResponse.json({ data: withVisits() }) });
    server.use(
      http.get(`${API}/services`, () =>
        HttpResponse.json(
          paginated([
            aService(),
            aService({ id: '01JSERVICEOLD0000000000000', name: 'Old vigil', archived: true }),
          ]),
        ),
      ),
      http.post(`${API}/people/${ID}/visits`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(
          {
            data: withVisits({
              journey_status: 'third_timer',
              visit_count: 3,
              visits: [aVisit({ id: '01JVISIT000000000000000002', held_on: '2026-12-13' }), ...TWO_VISITS],
            }),
          },
          { status: 201 },
        );
      }),
    );
    // Sunday 13 December 2026, 11:00 in Lagos.
    vi.useFakeTimers({ now: new Date('2026-12-13T10:00:00Z'), toFake: ['Date'] });
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Record a visit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Record a visit' });
    await user.click(within(dialog).getByRole('button', { name: /Service/ }));
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Sunday service']);
    await user.click(screen.getByRole('option', { name: 'Sunday service' }));
    await user.click(within(dialog).getByRole('button', { name: 'Record visit' }));

    await waitFor(() => expect(body).toEqual({ service_id: aService().id, held_on: '2026-12-13' }));
    expect(await screen.findByText('Visit recorded')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('region', { name: 'Visits' })).toHaveTextContent('3 of 5'));
  });

  test('warns that a fifth visit makes them a member, for good', async () => {
    servePerson({
      person: () => HttpResponse.json({ data: withVisits({ journey_status: 'fourth_timer', visit_count: 4 }) }),
    });
    server.use(http.get(`${API}/services`, () => HttpResponse.json(paginated([aService()]))));
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Record a visit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Record a visit' });
    expect(dialog).toHaveTextContent(
      'This is Ada’s fifth visit. It makes them a member, and it can’t be taken back.',
    );
    expect(within(dialog).getByRole('button', { name: 'Record visit and make a member' })).toBeInTheDocument();
  });

  test('a visit already recorded that day says so in the dialog', async () => {
    servePerson({ person: () => HttpResponse.json({ data: withVisits() }) });
    server.use(
      http.get(`${API}/services`, () => HttpResponse.json(paginated([aService()]))),
      http.post(`${API}/people/${ID}/visits`, () =>
        HttpResponse.json(
          { message: 'A visit on 6 Dec 2026 is already recorded.', code: 'visit_already_recorded' },
          { status: 409 },
        ),
      ),
    );
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Record a visit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Record a visit' });
    await user.click(within(dialog).getByRole('button', { name: /Service/ }));
    await user.click(screen.getByRole('option', { name: 'Sunday service' }));
    await user.click(within(dialog).getByRole('button', { name: 'Record visit' }));

    expect(await within(dialog).findByText('A visit on 6 Dec 2026 is already recorded.')).toBeInTheDocument();
  });

  test('takes back a visit recorded by mistake', async () => {
    let removed = false;
    servePerson({ person: () => HttpResponse.json({ data: withVisits() }) });
    server.use(
      http.delete(`${API}/people/${ID}/visits/${aVisit().id}`, () => {
        removed = true;
        return HttpResponse.json({
          data: withVisits({ journey_status: 'not_contacted', visit_count: 1, visits: [TWO_VISITS[1]] }),
        });
      }),
    );
    const { user } = open();

    const card = await screen.findByRole('region', { name: 'Visits' });
    await user.click(within(card).getByRole('button', { name: 'Take back the visit on Sun 6 Dec 2026' }));
    const confirm = await screen.findByRole('alertdialog');
    expect(confirm).toHaveTextContent('Sunday service, Sun 6 Dec 2026');
    await user.click(within(confirm).getByRole('button', { name: 'Take back' }));

    await waitFor(() => expect(removed).toBe(true));
    expect(await screen.findByText('Visit taken back')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('region', { name: 'Visits' })).toHaveTextContent('1 of 5'));
  });

  test('a member’s page has no Visits card', async () => {
    servePerson({ person: () => HttpResponse.json({ data: aPerson(A_MEMBER) }) });
    openMember();

    await screen.findByRole('region', { name: 'About' });
    expect(screen.queryByRole('region', { name: 'Visits' })).not.toBeInTheDocument();
  });
});

describe('a member’s units and sign-in (phase O)', () => {
  test('lists their units with their place in each', async () => {
    servePerson({
      person: () =>
        HttpResponse.json({
          data: aPerson({
            ...A_MEMBER,
            units: [
              { id: 'UNIT1', name: 'Choir', position: 'leader' },
              { id: 'UNIT2', name: 'Ushering', position: 'member' },
            ],
          }),
        }),
    });
    openMember();

    const units = await screen.findByRole('region', { name: 'Units' });
    expect(within(units).getByRole('heading', { level: 2, name: 'Units' })).toBeInTheDocument();
    const [choir, ushering] = within(units).getAllByRole('listitem');
    expect(choir).toHaveTextContent('ChoirLeader');
    expect(ushering).toHaveTextContent('UsheringMember');
  });

  test('says a member in no unit isn’t in the Glory Team', async () => {
    servePerson({ person: () => HttpResponse.json({ data: aPerson({ ...A_MEMBER, glory_team: false }) }) });
    openMember();

    expect(await screen.findByRole('region', { name: 'Units' })).toHaveTextContent('Not in a unit yet.');
  });

  test('an admin adds them to a unit from their page; nobody else is offered it (ADR 0061)', async () => {
    let added = null;
    servePerson({ person: () => HttpResponse.json({ data: aPerson({ ...A_MEMBER, units: [{ id: 'UNIT1', name: 'Choir', position: 'leader' }] }) }) });
    server.use(
      http.get(`${API}/units`, () => HttpResponse.json(paginated([aUnit({ id: 'UNIT1', name: 'Choir' }), aUnit({ id: 'UNIT2', name: 'Ushering' })]))),
      http.post(`${API}/units/UNIT2/members`, async ({ request }) => {
        added = await request.json();
        return HttpResponse.json({ data: { added: [{ id: ID, name: 'Ada Okafor', signed_out: false }], already_in: [], skipped: [] } });
      }),
    );
    const seenByWorker = openMember();
    await screen.findByRole('region', { name: 'Units' });
    expect(screen.queryByRole('button', { name: 'Add to a unit' })).not.toBeInTheDocument();
    seenByWorker.unmount();
    const { user } = openMember('admin');

    const units = await screen.findByRole('region', { name: 'Units' });
    await user.click(within(units).getByRole('button', { name: 'Add to a unit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add Ada Okafor to a unit' });
    await user.click(await within(dialog).findByRole('button', { name: /Unit$/ }));
    await user.click(await screen.findByRole('option', { name: 'Ushering' }));
    await user.click(within(dialog).getByRole('button', { name: 'Add to the unit' }));

    expect(await screen.findByText('Ada Okafor joined Ushering.')).toBeInTheDocument();
    expect(added).toEqual({ person_ids: [ID] });
  });

  test('those who see accounts see how a member signs in, with a link to its details', async () => {
    servePerson({
      person: () =>
        HttpResponse.json({
          data: aPerson({
            ...A_MEMBER,
            account: { id: 'U7', role: 'worker', status: 'active', last_sign_in_at: '2026-12-10T08:00:00Z' },
          }),
        }),
    });
    renderWithApp({ route: `/dashboard/members/${ID}`, session: aSession(), me: aMeAs('leader') });

    const signIn = await screen.findByRole('region', { name: 'Sign-in' });
    expect(within(signIn).getByRole('heading', { level: 2, name: 'Sign-in' })).toBeInTheDocument();
    expect(signIn.querySelector('dt .size-8.rounded-inner')).not.toBeNull();
    expect(signIn).toHaveTextContent('RoleMember');
    expect(signIn).toHaveTextContent('Active');
    expect(signIn).toHaveTextContent('Last signed in10 Dec 2026');
    // A Follow-up leader only sees it; an admin manages it.
    expect(within(signIn).getByRole('link', { name: 'See sign-in details' })).toHaveAttribute(
      'href',
      `/dashboard/members/${ID}/account`,
    );
  });

  test('an admin manages a member’s sign-in from their page', async () => {
    servePerson({
      person: () =>
        HttpResponse.json({
          data: aPerson({ ...A_MEMBER, account: { id: 'U7', role: 'worker', status: 'invited', last_sign_in_at: null } }),
        }),
    });
    openMember('admin');

    const signIn = await screen.findByRole('region', { name: 'Sign-in' });
    expect(signIn).toHaveTextContent('Invited');
    expect(signIn).toHaveTextContent('Last signed inNever');
    expect(within(signIn).getByRole('link', { name: 'Manage sign-in' })).toHaveAttribute(
      'href',
      `/dashboard/members/${ID}/account`,
    );
  });

  test('a member who doesn’t sign in has no Sign-in card', async () => {
    servePerson({ person: () => HttpResponse.json({ data: aPerson({ ...A_MEMBER, has_account: false }) }) });
    openMember('admin');

    await screen.findByRole('region', { name: 'Units' });
    expect(screen.queryByRole('region', { name: 'Sign-in' })).not.toBeInTheDocument();
  });
});

describe('an address that bounced for good (phase Q)', () => {
  const bounced = (can = {}) =>
    aPerson({ email: 'ada@example.com', email_bounced_at: '2026-12-16T08:00:00Z', can: { ...aPerson().can, ...can } });

  test('says so under the email, and whoever may change their details can try it again', async () => {
    let retried = 0;
    servePerson({ person: () => HttpResponse.json({ data: bounced() }) });
    server.use(
      http.post(`${API}/people/${ID}/email-retry`, () => {
        retried += 1;
        return HttpResponse.json({ data: aPerson({ email: 'ada@example.com', email_bounced_at: null }) });
      }),
    );
    const { user } = open();

    const contact = await screen.findByRole('region', { name: 'Contact' });
    expect(contact).toHaveTextContent('Emails to this address bounced on 16 Dec 2026, so messages stopped going to it.');
    await user.click(within(contact).getByRole('button', { name: 'Try this address again' }));

    await waitFor(() => expect(contact).not.toHaveTextContent('bounced'));
    expect(retried).toBe(1);
    expect(await screen.findByText('Messages will go to this address again.')).toBeInTheDocument();
  });

  test('has no button for someone who may not change their details', async () => {
    servePerson({ person: () => HttpResponse.json({ data: bounced({ edit: false }) }) });
    open();

    const contact = await screen.findByRole('region', { name: 'Contact' });
    expect(contact).toHaveTextContent('bounced on 16 Dec 2026');
    expect(within(contact).queryByRole('button', { name: 'Try this address again' })).not.toBeInTheDocument();
  });

  test('says when trying again failed, and keeps the notice', async () => {
    servePerson({ person: () => HttpResponse.json({ data: bounced() }) });
    server.use(
      http.post(`${API}/people/${ID}/email-retry`, () =>
        HttpResponse.json({ message: 'Something went wrong.', code: 'server_error' }, { status: 500 }),
      ),
    );
    const { user } = open();

    const contact = await screen.findByRole('region', { name: 'Contact' });
    await user.click(within(contact).getByRole('button', { name: 'Try this address again' }));

    expect(await screen.findByText(/Couldn’t try this address again/)).toBeInTheDocument();
    expect(contact).toHaveTextContent('bounced on 16 Dec 2026');
  });
});

describe('the page appears whole, so nothing moves under a finger', () => {
  /** A response held back until `release()`. */
  const held = () => {
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    return { gate, release };
  };
  /** The person has arrived, yet the page keeps its skeleton. */
  const stillLoading = async (queryClient) => {
    await waitFor(() => expect(queryClient.getQueryState(['people', 'detail', ID])?.status).toBe('success'));
    await expect(screen.findByRole('heading', { level: 1, name: 'Ada Okafor' }, { timeout: 300 })).rejects.toThrow();
    expect(screen.getByRole('heading', { level: 1, name: 'Person' })).toBeInTheDocument();
  };

  test('waits for the welcome as well as the person, then shows the Welcome card as it is', async () => {
    const welcome = held();
    servePerson({ person: () => HttpResponse.json({ data: aPerson({ source: 'form', welcome_status: 'pending' }) }) });
    server.use(
      http.get(`${API}/people/${ID}/welcome`, async () => {
        await welcome.gate;
        return HttpResponse.json({ data: aWelcome() });
      }),
    );
    const { queryClient } = open();

    await stillLoading(queryClient);
    welcome.release();
    expect(await screen.findByRole('heading', { level: 1, name: 'Ada Okafor' })).toBeInTheDocument();
    const card = screen.getByRole('region', { name: 'Welcome' });
    expect(within(card).getByText('Not welcomed yet')).toBeInTheDocument();
    expect(within(card).getByRole('link', { name: 'WhatsApp' })).toBeInTheDocument();
  });

  test('waits for the bookings as well as the person, then shows the Booked card as it is', async () => {
    const bookings = held();
    servePerson();
    server.use(
      http.get(`${API}/people/${ID}/bookings`, async () => {
        await bookings.gate;
        return HttpResponse.json(paginated([]));
      }),
    );
    const { queryClient } = open();

    await stillLoading(queryClient);
    bookings.release();
    expect(await screen.findByRole('heading', { level: 1, name: 'Ada Okafor' })).toBeInTheDocument();
    const card = screen.getByRole('region', { name: 'Booked' });
    expect(within(card).getByText('Nothing booked.')).toBeInTheDocument();
    expect(card.querySelector('[data-skeleton-booking]')).toBeNull();
  });

  test('a welcome that couldn’t load doesn’t hold the page back: the card offers Try again', async () => {
    servePerson({ person: () => HttpResponse.json({ data: aPerson({ source: 'form', welcome_status: 'pending' }) }) });
    server.use(http.get(`${API}/people/${ID}/welcome`, () => HttpResponse.json({ message: 'Server error' }, { status: 500 })));
    open();

    expect(await screen.findByRole('heading', { level: 1, name: 'Ada Okafor' })).toBeInTheDocument();
    const card = screen.getByRole('region', { name: 'Welcome' });
    expect(await within(card).findByText('We couldn’t load the welcome.')).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  test('bookings tried again after failing to load show in their card; the page keeps its place', async () => {
    const retry = held();
    let failing = true;
    servePerson();
    server.use(
      http.get(`${API}/people/${ID}/bookings`, async () => {
        if (failing) return HttpResponse.json({ message: 'Server error' }, { status: 500 });
        await retry.gate;
        return HttpResponse.json(paginated([]));
      }),
    );
    const { user } = open();

    expect(await screen.findByRole('heading', { level: 1, name: 'Ada Okafor' })).toBeInTheDocument();
    const card = screen.getByRole('region', { name: 'Booked' });
    expect(await within(card).findByText('This couldn’t load')).toBeInTheDocument();
    failing = false;
    await user.click(within(card).getByRole('button', { name: 'Try again' }));

    expect(await within(card).findByText('', { selector: '[data-skeleton-booking]' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Ada Okafor' })).toBeInTheDocument();
    retry.release();
    expect(await within(card).findByText('Nothing booked.')).toBeInTheDocument();
  });
});
