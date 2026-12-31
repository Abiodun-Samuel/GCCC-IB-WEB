import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, anEvent, anEventCard, anEventImage, paginated } from '@/test/fixtures';
import { pageColumnOf } from '@/test/queries';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// One event in the dashboard (owner, 2026-12-11, item 9: "an expertly designed details page").
const FIRST = { timeout: 10_000 };
const ID = '01JEVENT000000000000000001';
/** A banner's facts, term to value. */
const factsOf = (region) =>
  Object.fromEntries([...region.querySelectorAll('dt')].map((term) => [term.textContent, term.nextElementSibling.textContent]));
const showing = (event) => server.use(http.get(`${API}/events/${ID}`, () => HttpResponse.json({ data: event })));

describe('EventPage', () => {
  test('when and where, its words in paragraphs, Watch, and registering with its question', async () => {
    showing(anEvent());
    const sent = [];
    server.use(
      http.post(`${API}/events/${ID}/registration`, async ({ request }) => {
        sent.push(await request.json());
        return HttpResponse.json({ data: { registered: true } }, { status: 201 });
      }),
    );
    const { user } = renderWithApp({ route: `/dashboard/events/${ID}`, session: aSession(), me: aMe('worker') });

    expect(await screen.findByRole('heading', { level: 1, name: 'Carol Night' }, FIRST)).toBeInTheDocument();
    expect(screen.getByText('Sun 20 Dec 2026')).toBeInTheDocument();
    expect(screen.getByText('6:00 pm to 9:00 pm')).toBeInTheDocument();
    expect(screen.getByText('Bring a friend.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Watch Carol Night (opens in a new tab)' })).toHaveAttribute('href', 'https://youtube.com/watch?v=abc');

    const panel = screen.getByRole('region', { name: 'Registration' });
    await user.click(within(panel).getByRole('button', { name: 'Register' }));
    expect(await within(panel).findByText('Choose one.')).toBeInTheDocument();
    await user.click(within(panel).getByRole('radio', { name: 'Second' }));
    await user.click(within(panel).getByRole('button', { name: 'Register' }));

    await waitFor(() => expect(sent).toEqual([{ answers: { service: 'Second' } }]));
  });

  test('registered, they can cancel while registration is open', async () => {
    showing(anEvent({ registered: true }));
    let cancelled = false;
    server.use(
      http.delete(`${API}/events/${ID}/registration`, () => {
        cancelled = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user } = renderWithApp({ route: `/dashboard/events/${ID}`, session: aSession(), me: aMe('worker') });

    await screen.findByText('You’re registered.', {}, FIRST);
    await user.click(screen.getByRole('button', { name: 'Cancel my registration' }));
    await waitFor(() => expect(cancelled).toBe(true));
  });

  test('says why registration isn’t open', async () => {
    showing(anEvent({ registration: { mode: 'anyone', state: 'not_yet', opens_at: '2026-12-11T23:00:00Z', closes_at: '2026-12-20T17:00:00Z' } }));
    renderWithApp({ route: `/dashboard/events/${ID}`, session: aSession(), me: aMe('worker') });

    expect(await screen.findByText('Registration opens on Sat 12 Dec 2026.', {}, FIRST)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Register' })).not.toBeInTheDocument();
  });

  test('admins edit it, see who registered, and delete it', async () => {
    showing(anEvent());
    let deleted = false;
    server.use(
      http.delete(`${API}/events/${ID}`, () => {
        deleted = true;
        return new HttpResponse(null, { status: 204 });
      }),
      http.get(`${API}/events`, () => HttpResponse.json(paginated([]))),
    );
    const { user, router } = renderWithApp({ route: `/dashboard/events/${ID}`, session: aSession(), me: aMe('admin') });

    expect(await screen.findByRole('link', { name: 'Edit' }, FIRST)).toHaveAttribute('href', `/dashboard/events/${ID}/edit`);
    expect(screen.getByRole('link', { name: 'Registrations (3)' })).toHaveAttribute('href', `/dashboard/events/${ID}/registrations`);
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete event' }));

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/events'));
    expect(deleted).toBe(true);
  });

  test('a member doesn’t get the admin’s actions', async () => {
    showing(anEvent());
    renderWithApp({ route: `/dashboard/events/${ID}`, session: aSession(), me: aMe('worker') });

    await screen.findByRole('heading', { level: 1, name: 'Carol Night' }, FIRST);
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument();
  });

  test('one that isn’t there says so', async () => {
    server.use(http.get(`${API}/events/${ID}`, () => HttpResponse.json({ message: 'Not found.' }, { status: 404 })));
    renderWithApp({ route: `/dashboard/events/${ID}`, session: aSession(), me: aMe('worker') });

    expect(await screen.findByRole('heading', { name: 'This event isn’t here' }, FIRST)).toBeInTheDocument();
  });

  test('says when registration closes to the minute, and that a past event without registration has passed', async () => {
    showing(anEvent());
    const first = renderWithApp({ route: `/dashboard/events/${ID}`, session: aSession(), me: aMe('worker') });
    expect(await screen.findByText('Registration closes Sun 20 Dec 2026, 6:00 pm.', {}, FIRST)).toBeInTheDocument();
    first.unmount();

    showing(anEvent({ timing: 'past', registration: { mode: 'off', state: 'off', opens_at: null, closes_at: '2026-12-20T17:00:00Z' } }));
    renderWithApp({ route: `/dashboard/events/${ID}`, session: aSession(), me: aMe('worker') });
    expect(await screen.findByText('This event has passed.', {}, FIRST)).toBeInTheDocument();
  });

  test('admins still reach the registrations after turning registration off', async () => {
    showing(anEvent({ registration: { mode: 'off', state: 'off', opens_at: null, closes_at: '2026-12-20T17:00:00Z' } }));
    renderWithApp({ route: `/dashboard/events/${ID}`, session: aSession(), me: aMe('admin') });

    expect(await screen.findByRole('link', { name: 'Registrations (3)' }, FIRST)).toBeInTheDocument();
  });

  test('each further picture opens full size, by its own name', async () => {
    showing(anEvent({ images: [anEventImage(), anEventImage({ id: '01JIMAGE000000000000000002', full: 'https://res.cloudinary.com/demo/full-2' })] }));
    renderWithApp({ route: `/dashboard/events/${ID}`, session: aSession(), me: aMe('worker') });

    expect(await screen.findByRole('link', { name: 'Open picture 2 full size (opens in a new tab)' }, FIRST)).toHaveAttribute('href', 'https://res.cloudinary.com/demo/full-2');
  });

  // Item 9 (phase O): an event that is one of the services says which, with its meeting link while it's on or to come.
  const FRIDAY = { id: '01JSERVICEFRIDAY0000000000', name: 'Friday prayer', mode: 'online', meeting_url: 'https://meet.example.org/gccc' };

  test('an event of an online service names it and offers Join online', async () => {
    showing(anEvent({ service: FRIDAY }));
    renderWithApp({ route: `/dashboard/events/${ID}`, session: aSession(), me: aMe('worker') });

    const service = (await screen.findByText('Service', { selector: 'dt' }, FIRST)).closest('div');
    expect(service).toHaveTextContent('Friday prayer (online)');
    expect(within(service).getByRole('link', { name: 'Join online (opens in a new tab)' })).toHaveAttribute('href', 'https://meet.example.org/gccc');
  });

  test('an onsite service has no meeting link, a past one offers none, and most events have no service', async () => {
    showing(anEvent({ service: { ...FRIDAY, mode: 'onsite', meeting_url: null, name: 'Sunday service' } }));
    const { unmount } = renderWithApp({ route: `/dashboard/events/${ID}`, session: aSession(), me: aMe('worker') });
    const service = (await screen.findByText('Service', { selector: 'dt' }, FIRST)).closest('div');
    expect(service).toHaveTextContent('Sunday service');
    expect(service).not.toHaveTextContent('online');
    unmount();

    showing(anEvent({ service: FRIDAY, timing: 'past' }));
    const past = renderWithApp({ route: `/dashboard/events/${ID}`, session: aSession(), me: aMe('worker') });
    expect(await screen.findByText('Friday prayer (online)', {}, FIRST)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Join online/ })).not.toBeInTheDocument();
    past.unmount();

    showing(anEvent());
    renderWithApp({ route: `/dashboard/events/${ID}`, session: aSession(), me: aMe('worker') });
    await screen.findByRole('heading', { level: 1, name: 'Carol Night' }, FIRST);
    expect(screen.queryByText('Service', { selector: 'dt' })).not.toBeInTheDocument();
  });

  test('the event’s banner: title, labels, the admin’s buttons and its facts (design A)', async () => {
    showing(anEvent({ service: FRIDAY }));
    renderWithApp({ route: `/dashboard/events/${ID}`, session: aSession(), me: aMe('admin') });

    const banner = await screen.findByRole('region', { name: 'Carol Night' }, FIRST);
    expect(banner.querySelector('[data-banner-labels]')).toHaveTextContent('Upcoming');
    expect(factsOf(banner)).toMatchObject({
      Day: 'Sun 20 Dec 2026',
      Time: '6:00 pm to 9:00 pm',
      Where: 'The church hall',
    });
    expect(factsOf(banner).Service).toContain('Friday prayer (online)');
    expect(within(banner).getByRole('link', { name: 'Join online (opens in a new tab)' })).toBeInTheDocument();
    const actions = within(banner).getByRole('group', { name: 'Actions' });
    expect(within(actions).getByRole('link', { name: 'Edit' })).toBeInTheDocument();
    expect(within(actions).getByRole('link', { name: 'Registrations (3)' })).toBeInTheDocument();
    expect(within(actions).getByRole('button', { name: 'Delete' })).toBeInTheDocument();
    // The banner has the facts: no second card of them under it.
    expect(screen.getAllByText('Time', { selector: 'dt' })).toHaveLength(1);
    const about = screen.getByRole('region', { name: 'About this event' });
    expect(within(about).getByRole('heading', { level: 2, name: 'About this event' })).toBeInTheDocument();
    expect(about.querySelector('.bg-primary-100')).not.toBeNull();
  });

  test('the banner and the parts under it are spaced apart, as on a person’s page', async () => {
    showing(anEvent());
    renderWithApp({ route: `/dashboard/events/${ID}`, session: aSession(), me: aMe('admin') });

    const banner = await screen.findByRole('region', { name: 'Carol Night' }, FIRST);
    expect(pageColumnOf(banner)).toHaveClass('flex', 'flex-col', 'gap-6');
  });

  test('someone who doesn’t run the church gets no buttons in the banner', async () => {
    showing(anEvent());
    renderWithApp({ route: `/dashboard/events/${ID}`, session: aSession(), me: aMe('worker') });

    const banner = await screen.findByRole('region', { name: 'Carol Night' }, FIRST);
    expect(banner.querySelector('[data-banner-actions]')).toBeNull();
  });

  test('opened from the list, its loading banner has the event’s own title, labels, buttons and facts', async () => {
    // A draft service with no venue and no registration: Upcoming and Draft, Edit and Delete, Day, Time and Service.
    const card = anEventCard({
      venue: null,
      has_service: true,
      published: false,
      registration: { ...anEventCard().registration, mode: 'off' },
    });
    server.use(
      http.get(`${API}/events`, () => HttpResponse.json(paginated([card]))),
      http.get(`${API}/events/${ID}`, () => new Promise(() => {})),
    );
    const { user } = renderWithApp({ route: '/dashboard/events', session: aSession(), me: aMe('admin') });

    await user.click(await screen.findByRole('link', { name: 'Carol Night' }, FIRST));
    const banner = (await screen.findByRole('heading', { level: 1, name: 'Carol Night' }, FIRST)).closest('[data-skeleton-banner]');
    expect(banner).not.toBeNull();
    expect([...banner.querySelectorAll('dt')].map((term) => term.textContent)).toEqual(['Day', 'Time', 'Service']);
    expect(banner.querySelector('[data-banner-labels]').children).toHaveLength(2);
    expect(banner.querySelector('[data-banner-actions]').children).toHaveLength(2);
    // Its card has no cover, so none stands in for one.
    expect(document.querySelectorAll('[data-cover-skeleton]')).toHaveLength(0);
  });

  test('Registration is a Panel with its round icon, loading and loaded (design A)', async () => {
    const pending = {};
    server.use(
      http.get(
        `${API}/events/${ID}`,
        () =>
          new Promise((resolve) => {
            pending.release = () => resolve(HttpResponse.json({ data: anEvent() }));
          }),
      ),
    );
    renderWithApp({ route: `/dashboard/events/${ID}`, session: aSession(), me: aMe('worker') });

    await screen.findByRole('heading', { level: 1, name: 'Event' }, FIRST);
    const waiting = screen.getByText('Registration', { selector: 'h2' }).closest('section');
    expect(waiting.querySelectorAll('.rounded-full.bg-primary-100')).toHaveLength(1);
    // Opened by its address, nothing says whether it has a cover, so one is drawn.
    expect(document.querySelectorAll('[data-cover-skeleton]')).toHaveLength(1);
    await waitFor(() => expect(pending.release).toBeTypeOf('function'));
    pending.release();

    const panel = await screen.findByRole('region', { name: 'Registration' }, FIRST);
    expect(panel.querySelectorAll('.rounded-full.bg-primary-100')).toHaveLength(1);
  });

  test('while it loads, the banner stands in with its facts, over the body without a facts card', async () => {
    server.use(http.get(`${API}/events/${ID}`, () => new Promise(() => {})));
    renderWithApp({ route: `/dashboard/events/${ID}`, session: aSession(), me: aMe('worker') });

    const banner = (await screen.findByRole('heading', { level: 1, name: 'Event' }, FIRST)).closest('[data-skeleton-banner]');
    expect([...banner.querySelectorAll('dt')].map((term) => term.textContent)).toEqual(['Day', 'Time', 'Where']);
    expect(banner.querySelector('[data-banner-labels]').children).toHaveLength(1);
    expect(document.querySelectorAll('[data-fact-skeleton]')).toHaveLength(0);
  });
});
