import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { loadPreview } from '@/lib/files/squareImage';
import { aMe, anEvent, anEventImage, aService, paginated } from '@/test/fixtures';
import { mockViewport } from '@/test/matchMedia';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// jsdom can't decode pictures: reading them is checked on its own (squareImage.test.js).
vi.mock('@/lib/files/squareImage', async (original) => ({ ...(await original()), loadPreview: vi.fn() }));

// Making and changing events (admins and super admins, item 9).
const FIRST = { timeout: 10_000 };
const ID = '01JEVENT000000000000000001';
// Made in each test, after its clock is set, so the session is fresh then.
const admin = () => ({ session: aSession(), me: aMe('admin') });

/** The editor's side panel, where the event shows as people will see it (phase Q item 6). */
const preview = () => screen.getByRole('region', { name: 'Preview' });
const jpeg = (name) => new File(['jpeg'], name, { type: 'image/jpeg' });
const chooseTime = async (user, label, time) => {
  await user.click(screen.getByRole('button', { name: new RegExp(`${label}$`) }));
  await user.click(screen.getByRole('option', { name: time }));
};

describe('EventEditorPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-12-17T10:00:00Z'));
    // A laptop: the preview and the buttons beside the form. The phone test makes it narrower.
    mockViewport(1440);
    loadPreview.mockImplementation(async (file) => ({ name: file.name, width: 1280, height: 720, close: vi.fn() }));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  test('a new event: its words, when, links and who sees it, saved as before, then its page', async () => {
    const sent = [];
    server.use(
      http.post(`${API}/events`, async ({ request }) => {
        sent.push(await request.json());
        return HttpResponse.json({ data: anEvent() }, { status: 201 });
      }),
      http.get(`${API}/events/${ID}`, () => HttpResponse.json({ data: anEvent() })),
    );
    const { user, router } = renderWithApp({ route: '/dashboard/events/new', ...admin() });

    await user.type(await screen.findByLabelText('Title', {}, FIRST), 'Carol Night');
    await user.type(screen.getByLabelText(/^Description/), 'Songs.');
    await user.type(screen.getByLabelText(/^Where/), 'The church hall');
    await user.click(screen.getByRole('button', { name: 'Create event' }));

    await waitFor(() => expect(pathOf(router)).toBe(`/dashboard/events/${ID}`));
    expect(await screen.findByText('Event created.')).toBeInTheDocument();
    expect(sent[0]).toMatchObject({
      title: 'Carol Night',
      description: 'Songs.',
      venue: 'The church hall',
      starts_on: '2026-12-17',
      starts_time: '18:00',
      ends_on: '2026-12-17',
      ends_time: '21:00',
      video_url: null,
      published: true,
      featured: false,
      registration_mode: 'off',
      questions: [],
      service_id: null,
    });
  });

  // Item 9 (phase O): an event may belong to a service, but needn't.
  const SUNDAY = aService();
  const FRIDAY = aService({ id: '01JSERVICEFRIDAY0000000000', name: 'Friday prayer', mode: 'online', weekday: 5 });
  const OLD = aService({ id: '01JSERVICEOLD0000000000000', name: 'Old vigil', archived: true });
  const servicesAre = (...services) => server.use(http.get(`${API}/services`, () => HttpResponse.json(paginated(services))));

  test('a new event may be part of a service: none unless chosen, archived ones not offered', async () => {
    const sent = [];
    servicesAre(SUNDAY, FRIDAY, OLD);
    server.use(
      http.post(`${API}/events`, async ({ request }) => {
        sent.push(await request.json());
        return HttpResponse.json({ data: anEvent() }, { status: 201 });
      }),
      http.get(`${API}/events/${ID}`, () => HttpResponse.json({ data: anEvent() })),
    );
    const { user, router } = renderWithApp({ route: '/dashboard/events/new', ...admin() });

    await user.type(await screen.findByLabelText('Title', {}, FIRST), 'Carol Night');
    await user.click(await screen.findByRole('button', { name: /^None\s*Service/ }));
    const options = screen.getAllByRole('option').map((option) => option.textContent);
    expect(options).toEqual(['None', 'Sunday service', 'Friday prayer']);
    await user.click(screen.getByRole('option', { name: 'Friday prayer' }));
    await user.click(screen.getByRole('button', { name: 'Create event' }));

    await waitFor(() => expect(pathOf(router)).toBe(`/dashboard/events/${ID}`));
    expect(sent[0]).toMatchObject({ service_id: FRIDAY.id });
  });

  test('editing an event of a service starts on it, keeps an archived one, and None clears it', async () => {
    const sent = [];
    servicesAre(SUNDAY, OLD);
    const event = anEvent({ service: { id: OLD.id, name: OLD.name, mode: 'onsite', meeting_url: null } });
    server.use(
      http.get(`${API}/events/${ID}`, () => HttpResponse.json({ data: event })),
      http.patch(`${API}/events/${ID}`, async ({ request }) => {
        sent.push(await request.json());
        return HttpResponse.json({ data: event });
      }),
    );
    const { user } = renderWithApp({ route: `/dashboard/events/${ID}/edit`, ...admin() });

    await user.click(await screen.findByRole('button', { name: /^Old vigil\s*Service/ }, FIRST));
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['None', 'Sunday service', 'Old vigil']);
    await user.click(screen.getByRole('option', { name: 'None' }));
    await user.click(screen.getByRole('button', { name: 'Save event' }));

    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].service_id).toBeNull();
  });

  test('it must end after it starts, and links must be https', async () => {
    const { user } = renderWithApp({ route: '/dashboard/events/new', ...admin() });
    await user.type(await screen.findByLabelText('Title', {}, FIRST), 'Carol Night');
    await user.type(screen.getByLabelText(/^Video link/), 'http://example.com');
    await chooseTime(user, 'End time', '5:00 pm');

    await user.click(screen.getByRole('button', { name: 'Create event' }));

    expect(await screen.findByText('It must end after it starts.')).toBeInTheDocument();
    expect(screen.getByText('Use a link that starts with https://.')).toBeInTheDocument();
  });

  test('editing keeps a question\u2019s key, and a choice needs two options', async () => {
    const sent = [];
    server.use(
      http.get(`${API}/events/${ID}`, () => HttpResponse.json({ data: anEvent() })),
      http.patch(`${API}/events/${ID}`, async ({ request }) => {
        sent.push(await request.json());
        return HttpResponse.json({ data: anEvent() });
      }),
    );
    const { user } = renderWithApp({ route: `/dashboard/events/${ID}/edit`, ...admin() });

    const choices = await screen.findByLabelText(/^Choices/, {}, FIRST);
    await user.clear(choices);
    await user.type(choices, 'Only one');
    await user.click(screen.getByRole('button', { name: 'Save event' }));
    expect(await screen.findByText('Give at least 2 choices, one a line.')).toBeInTheDocument();

    await user.type(choices, '{Enter}Another');
    await user.click(screen.getByRole('button', { name: 'Save event' }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].questions).toEqual([{ key: 'service', label: 'Which service?', type: 'choice', options: ['Only one', 'Another'], required: true }]);
    expect(sent[0]).toMatchObject({ registration_mode: 'anyone', starts_on: '2026-12-20' });
  });

  test('pictures: the cover first, make another the cover, remove one', async () => {
    const second = anEventImage({ id: '01JIMAGE000000000000000002' });
    server.use(http.get(`${API}/events/${ID}`, () => HttpResponse.json({ data: anEvent({ images: [anEventImage(), second], cover: anEventImage() }) })));
    const calls = [];
    server.use(
      http.post(`${API}/events/${ID}/images/:image/cover`, ({ params }) => {
        calls.push(['cover', params.image]);
        return HttpResponse.json({ data: [] });
      }),
      http.delete(`${API}/events/${ID}/images/:image`, ({ params }) => {
        calls.push(['remove', params.image]);
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user } = renderWithApp({ route: `/dashboard/events/${ID}/edit`, ...admin() });

    const pictures = await screen.findByRole('list', { name: 'The event’s pictures' }, FIRST);
    expect(within(pictures).getByText('Cover')).toBeInTheDocument();
    await user.click(within(pictures).getByRole('button', { name: 'Make cover' }));
    await user.click(within(pictures).getByRole('button', { name: 'Remove picture 1' }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Remove picture' }));

    await waitFor(() => expect(calls).toEqual([['cover', second.id], ['remove', '01JIMAGE000000000000000001']]));
  });

  test('registration off hides its dates and questions; a half-written question opens them again with what it needs', async () => {
    const { user } = renderWithApp({ route: '/dashboard/events/new', ...admin() });
    await user.type(await screen.findByLabelText('Title', {}, FIRST), 'Carol Night');
    expect(screen.queryByRole('button', { name: 'Add a question' })).not.toBeInTheDocument();
    expect(screen.queryByText('Opens on')).not.toBeInTheDocument();

    await user.click(screen.getByText('Anyone'));
    await user.click(screen.getByRole('button', { name: 'Add a question' }));
    await user.click(screen.getByText('No registration'));
    expect(screen.queryByRole('button', { name: 'Add a question' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Create event' }));

    expect(await screen.findByText('Write the question.')).toBeVisible();
    expect(screen.getByText('Registration is off, but this needs fixing before the event can be saved.')).toBeInTheDocument();
  });

  test('removing a picture asks first', async () => {
    server.use(http.get(`${API}/events/${ID}`, () => HttpResponse.json({ data: anEvent({ images: [anEventImage()], cover: anEventImage() }) })));
    let removed = false;
    server.use(
      http.delete(`${API}/events/${ID}/images/:image`, () => {
        removed = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user } = renderWithApp({ route: `/dashboard/events/${ID}/edit`, ...admin() });

    await user.click(await screen.findByRole('button', { name: 'Remove picture 1' }, FIRST));
    expect(removed).toBe(false);
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Remove picture' }));
    await waitFor(() => expect(removed).toBe(true));
  });

  test('while an event loads, its five cards, the preview and the panel stand in', async () => {
    server.use(http.get(`${API}/events/${ID}`, () => new Promise(() => {})));
    renderWithApp({ route: `/dashboard/events/${ID}/edit`, ...admin() });

    await screen.findByRole('heading', { level: 1, name: 'Edit event' }, FIRST);
    const cards = document.querySelectorAll('[data-editor-card-skeleton]');
    expect(cards).toHaveLength(5);
    // The details: title, description, where and service (phase O).
    expect(cards[0].querySelector('[data-skeleton-fields]').children).toHaveLength(4);
    expect(document.querySelector('[data-editor-preview-skeleton]')).not.toBeNull();
    expect(document.querySelector('[data-editor-panel-skeleton]')).not.toBeNull();
  });

  test('the preview follows the title, the place, when it is and whether it’s published', async () => {
    const { user } = renderWithApp({ route: '/dashboard/events/new', ...admin() });

    await screen.findByLabelText('Title', {}, FIRST);
    expect(within(preview()).getByText('Untitled event')).toBeInTheDocument();
    expect(within(preview()).getByText('Thu 17 Dec 2026, 6:00 pm to 9:00 pm')).toBeInTheDocument();
    expect(within(preview()).getByText('Upcoming')).toBeInTheDocument();
    expect(within(preview()).queryByRole('link')).not.toBeInTheDocument();

    await user.type(screen.getByLabelText('Title'), 'Carol Night');
    await user.type(screen.getByLabelText(/^Where/), 'The church hall');
    await chooseTime(user, 'Start time', '7:00 pm');
    await user.click(screen.getByRole('switch', { name: 'Published' }));

    expect(within(preview()).getByText('Carol Night')).toBeInTheDocument();
    expect(within(preview()).getByText('The church hall')).toBeInTheDocument();
    expect(within(preview()).getByText('Thu 17 Dec 2026, 7:00 pm to 10:00 pm')).toBeInTheDocument();
    expect(within(preview()).getByText('Draft')).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Published' })).toHaveAccessibleDescription('Everyone signed in sees it, and it has a public page.');
  });

  test('moving the start keeps its length, and says when it is in full', async () => {
    const { user } = renderWithApp({ route: '/dashboard/events/new', ...admin() });

    expect(await screen.findByText('Thursday 17 December 2026, 6:00 pm to 9:00 pm', {}, FIRST)).toBeInTheDocument();
    await chooseTime(user, 'Start time', '10:30 pm');

    expect(await screen.findByText('Thursday 17 December, 10:30 pm to Friday 18 December 2026, 1:30 am')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /End time$/ })).toHaveTextContent('1:30 am');
  });

  test('pictures chosen before the first save go up after it, the cover first; one that fails is named and the event kept', async () => {
    // MSW can't read a multipart body here (its stream closes early), so the
    // second picture to go up fails, and the toast names which one that was.
    let uploads = 0;
    server.use(
      http.post(`${API}/events`, () => HttpResponse.json({ data: anEvent() }, { status: 201 })),
      http.get(`${API}/events/${ID}`, () => HttpResponse.json({ data: anEvent() })),
      http.post(`${API}/events/${ID}/images`, () => {
        uploads += 1;
        if (uploads === 2) {
          return HttpResponse.json({ message: 'The picture is too large.', code: 'validation_failed', errors: { image: ['Choose a picture of 5 MB or less.'] } }, { status: 422 });
        }
        return HttpResponse.json({ data: [anEventImage()] }, { status: 201 });
      }),
    );
    const { user, router } = renderWithApp({ route: '/dashboard/events/new', ...admin() });

    await user.type(await screen.findByLabelText('Title', {}, FIRST), 'Carol Night');
    await user.upload(document.querySelector('input[type="file"]'), jpeg('hall.jpg'));
    await user.upload(document.querySelector('input[type="file"]'), jpeg('choir.jpg'));
    const pictures = await screen.findByRole('list', { name: 'The event’s pictures' });
    // Drawn on the device, never from a local (blob:) address the live site's image rules refuse;
    // decoration beside the event's words, so hidden from assistive tech.
    await waitFor(() => expect(pictures.querySelectorAll('canvas[aria-hidden="true"]')).toHaveLength(2));
    expect(pictures.querySelector('img')).toBeNull();
    await user.click(within(pictures).getByRole('button', { name: 'Make cover' }));
    // The cover shows on the preview too.
    expect(preview().querySelector('canvas[aria-hidden="true"]')).not.toBeNull();

    await user.click(screen.getByRole('button', { name: 'Create event' }));

    // hall.jpg went second: the cover (choir.jpg) went first.
    expect(await screen.findByText('The event is saved, but hall.jpg wasn’t added: Choose a picture of 5 MB or less.')).toBeInTheDocument();
    expect(uploads).toBe(2);
    await waitFor(() => expect(pathOf(router)).toBe(`/dashboard/events/${ID}/edit`));
  });

  test('a picture chosen first can be taken out again before saving', async () => {
    const { user } = renderWithApp({ route: '/dashboard/events/new', ...admin() });

    await screen.findByLabelText('Title', {}, FIRST);
    await user.upload(document.querySelector('input[type="file"]'), jpeg('hall.jpg'));
    await user.click(await screen.findByRole('button', { name: 'Remove picture 1' }));

    expect(screen.queryByRole('list', { name: 'The event’s pictures' })).not.toBeInTheDocument();
    expect(await loadPreview.mock.results[0].value).toMatchObject({ name: 'hall.jpg' });
    expect((await loadPreview.mock.results[0].value).close).toHaveBeenCalled();
  });

  test('leaving with changes not saved asks first; with none, it just goes', async () => {
    const { user, router } = renderWithApp({ route: '/dashboard/events/new', ...admin() });

    await user.click(await screen.findByRole('link', { name: 'Back to Events' }, FIRST));
    // The address changes before the Events page has loaded; the form is gone once it shows.
    expect(await screen.findByRole('heading', { level: 1, name: 'Events' }, FIRST)).toBeInTheDocument();
    expect(pathOf(router)).toBe('/dashboard/events');

    await router.navigate('/dashboard/events/new');
    await user.type(await screen.findByLabelText('Title', {}, FIRST), 'Carol Night');
    await user.click(screen.getByRole('link', { name: 'Back to Events' }));
    const ask = await screen.findByRole('alertdialog', { name: 'Leave without saving?' });
    await user.click(within(ask).getByRole('button', { name: 'Keep editing' }));
    expect(pathOf(router)).toBe('/dashboard/events/new');
    expect(screen.getByLabelText('Title')).toHaveValue('Carol Night');

    await user.click(screen.getByRole('link', { name: 'Back to Events' }));
    await user.click(within(await screen.findByRole('alertdialog', { name: 'Leave without saving?' })).getByRole('button', { name: 'Leave' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Events' })).toBeInTheDocument();
    expect(pathOf(router)).toBe('/dashboard/events');
  });

  test('on a phone the preview is behind a button, and saving stays at the foot', async () => {
    mockViewport(375);
    const sent = [];
    server.use(
      http.post(`${API}/events`, async ({ request }) => {
        sent.push(await request.json());
        return HttpResponse.json({ data: anEvent() }, { status: 201 });
      }),
      http.get(`${API}/events/${ID}`, () => HttpResponse.json({ data: anEvent() })),
    );
    const { user } = renderWithApp({ route: '/dashboard/events/new', ...admin() });

    await user.type(await screen.findByLabelText('Title', {}, FIRST), 'Carol Night');
    expect(screen.queryByRole('region', { name: 'Preview' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Preview' }));
    const dialog = await screen.findByRole('dialog', { name: 'Preview' });
    expect(within(dialog).getByText('Carol Night')).toBeInTheDocument();
    await user.keyboard('{Escape}');

    const bar = screen.getByRole('group', { name: 'Save' });
    await user.click(within(bar).getByRole('button', { name: 'Create event' }));
    await waitFor(() => expect(sent).toHaveLength(1));
  });
});
