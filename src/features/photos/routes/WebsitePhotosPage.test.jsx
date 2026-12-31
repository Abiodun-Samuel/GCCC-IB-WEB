import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { aManagedPhoto, aMe } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// The website's photos on the dashboard (ADR 0063): uploading, ordering, describing, hiding, albums, deleting.
const FIRST = { timeout: 10_000 };
const HANGOUT = { id: 'album-hangout', name: 'Hangout 2026' };
const SUNDAYS = { id: 'album-sundays', name: 'Sundays' };

const LAUGHING = aManagedPhoto({ id: 'photo-1', description: 'Three women laughing', album_id: HANGOUT.id });
const CHOIR = aManagedPhoto({ id: 'photo-2', description: 'The choir singing', album_id: SUNDAYS.id });
const NAMELESS = aManagedPhoto({ id: 'photo-3', description: null });
const MINISTER = aManagedPhoto({ id: 'photo-4', description: 'A minister speaking', hidden: true });
const ABOUT = aManagedPhoto({ id: 'photo-5', section: 'about', description: 'The church outside' });

/**
 * What each upload's form held, but its file: MSW can't read a multipart body
 * under jsdom, so the fields are recorded as they're added. One upload goes at a time.
 * The file itself stays out of the body: under Vitest's jsdom its bytes are lost on the way,
 * and Node refuses to send a body shorter than its length says.
 */
const forms = new WeakMap();
let lastForm = null;
function recordForms() {
  const append = FormData.prototype.append;
  vi.spyOn(FormData.prototype, 'append').mockImplementation(function record(name, value) {
    if (!forms.has(this)) forms.set(this, {});
    lastForm = forms.get(this);
    if (name === 'image') return undefined;
    lastForm[name] = value;
    return append.call(this, name, value);
  });
}

/** The API's photos and albums, kept as it would keep them, with everything it was sent. */
function serve({ photos = [LAUGHING, CHOIR, NAMELESS, MINISTER, ABOUT], albums = [HANGOUT, SUNDAYS], limit = 200, refuse = {} } = {}) {
  const state = { photos: [...photos], albums: [...albums], sent: [] };
  const record = (what, body) => state.sent.push([what, body]);
  const change = (ids, changes) => {
    state.photos = state.photos.map((photo) => (ids.includes(photo.id) ? { ...photo, ...changes } : photo));
  };
  const inOrder = (rows, ids) => [...ids.map((id) => rows.find((row) => row.id === id)), ...rows.filter((row) => !ids.includes(row.id))];
  const album = ({ id, name }) => ({ id, name, photos_count: state.photos.filter((photo) => photo.album_id === id).length });

  server.use(
    http.get(`${API}/website-photos`, ({ request }) => {
      const section = new URL(request.url).searchParams.get('section');
      const count = (name) => state.photos.filter((photo) => photo.section === name).length;
      return HttpResponse.json({
        data: state.photos.filter((photo) => photo.section === section),
        meta: { counts: { hero: count('hero'), about: count('about'), gallery: count('gallery') }, limit },
      });
    }),
    http.post(`${API}/website-photos`, () => {
      const body = lastForm;
      record('upload', body);
      const refused = refuse[body.description]?.();
      if (refused) return refused;
      const photo = aManagedPhoto({ id: `new-${state.sent.length}`, album_id: null, ...body, description: body.description || null });
      state.photos.push(photo);
      return HttpResponse.json({ data: photo }, { status: 201 });
    }),
    http.patch(`${API}/website-photos/:id`, async ({ params, request }) => {
      const body = await request.json();
      record('change', { id: params.id, ...body });
      if (refuse.change) return refuse.change();
      change([params.id], body);
      return HttpResponse.json({ data: state.photos.find((photo) => photo.id === params.id) });
    }),
    http.post(`${API}/website-photos/order`, async ({ request }) => {
      const body = await request.json();
      record('order', body);
      if (refuse.order) return refuse.order();
      state.photos = inOrder(state.photos, body.ids);
      return new HttpResponse(null, { status: 204 });
    }),
    http.post(`${API}/website-photos/bulk`, async ({ request }) => {
      const { ids, ...changes } = await request.json();
      record('bulk', { ids, ...changes });
      change(ids, changes);
      return HttpResponse.json({ data: { updated: ids.length } });
    }),
    http.post(`${API}/website-photos/delete`, async ({ request }) => {
      const { ids } = await request.json();
      record('delete', ids);
      state.photos = state.photos.filter((photo) => !ids.includes(photo.id));
      return HttpResponse.json({ data: { deleted: ids.length } });
    }),
    http.get(`${API}/photo-albums`, () => HttpResponse.json({ data: state.albums.map(album) })),
    http.post(`${API}/photo-albums`, async ({ request }) => {
      const { name } = await request.json();
      record('add album', name);
      if (state.albums.some((other) => other.name === name)) {
        return HttpResponse.json({ message: 'Invalid', errors: { name: ['There’s already an album with that name.'] } }, { status: 422 });
      }
      const added = { id: `album-${name}`, name };
      state.albums.push(added);
      return HttpResponse.json({ data: album(added) }, { status: 201 });
    }),
    http.post(`${API}/photo-albums/order`, async ({ request }) => {
      const { ids } = await request.json();
      record('order albums', ids);
      state.albums = inOrder(state.albums, ids);
      return new HttpResponse(null, { status: 204 });
    }),
    http.patch(`${API}/photo-albums/:id`, async ({ params, request }) => {
      const { name } = await request.json();
      record('rename album', { id: params.id, name });
      state.albums = state.albums.map((row) => (row.id === params.id ? { ...row, name } : row));
      return HttpResponse.json({ data: album(state.albums.find((row) => row.id === params.id)) });
    }),
    http.delete(`${API}/photo-albums/:id`, ({ params }) => {
      record('delete album', params.id);
      change(state.photos.filter((photo) => photo.album_id === params.id).map(({ id }) => id), { album_id: null });
      state.albums = state.albums.filter((row) => row.id !== params.id);
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return state;
}

const open = (search = '') => renderWithApp({ route: `/dashboard/website-photos${search}`, session: aSession(), me: aMe('admin') });
const grid = (name = 'Gallery photos') => screen.findByRole('grid', { name }, FIRST);
const cards = () => screen.getAllByRole('row').map((row) => row.getAttribute('aria-label'));
const card = (name) => screen.getByRole('row', { name });
const tick = (user, name) => user.click(within(card(name)).getByRole('checkbox'));
const doTo = async (user, name, action) => {
  await user.click(within(card(name)).getByRole('button', { name: `Actions for ${name}` }));
  await user.click(await screen.findByRole('menuitem', { name: action }));
};
const aFile = (name, type = 'image/jpeg') => new File(['x'], name, { type });
const choose = (files) => fireEvent.change(document.querySelector('input[type="file"]'), { target: { files } });

beforeEach(() => {
  recordForms();
  vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ width: 1500, height: 1000, close: () => {} })));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('the website’s photos', () => {
  test('each section with how many it has, and the gallery’s photos in order, marked with what they need', async () => {
    serve();
    open();
    await grid();

    expect(screen.getByRole('heading', { level: 1, name: 'Website photos' })).toBeVisible();
    for (const name of ['Gallery, 4 photos', 'About, 1 photo', 'Hero']) expect(screen.getByRole('tab', { name })).toBeVisible();
    expect(cards()).toEqual(['Three women laughing', 'The choir singing', 'Photo 3, no description', 'A minister speaking']);
    expect(await within(card('Three women laughing')).findByText('Hangout 2026')).toBeVisible();
    expect(within(card('Photo 3, no description')).getByText('Needs a description')).toBeVisible();
    expect(within(card('A minister speaking')).getByText('Hidden')).toBeVisible();
  });

  test('another section has its own address, and says what an empty one does to the homepage', async () => {
    serve();
    const { user, router } = open();
    await grid();

    await user.click(screen.getByRole('tab', { name: /^About/ }));
    await grid('About photos');
    expect(cards()).toEqual(['The church outside']);
    expect(router.state.location.search).toBe('?section=about');
    expect(screen.queryByRole('button', { name: 'Albums' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /^Hero/ }));
    expect(await screen.findByRole('heading', { name: 'No hero photos yet' })).toBeVisible();
    expect(screen.getByText(/shows the church’s logo in their place/)).toBeVisible();
  });

  test('while it loads, placeholders the shape of the page', async () => {
    serve();
    server.use(http.get(`${API}/website-photos`, () => new Promise(() => {})));
    open();

    const waiting = await screen.findByTestId('photos-skeleton', {}, FIRST);
    expect(waiting.querySelectorAll('[data-card]').length).toBeGreaterThanOrEqual(8);
    expect(waiting.querySelector('[data-selection-bar-skeleton]')).toBeInTheDocument();
    // The upload area needs nothing from the server, so it's there already.
    expect(screen.getByRole('button', { name: 'Choose photos' })).toBeVisible();
    // Not "0" of anything before it's known, and the tabs keep the room for their counts.
    expect(screen.getByRole('button', { name: /Show/ })).toHaveTextContent(/^All photos$/);
  });

  test('if they can’t be loaded it says so, with another try', async () => {
    const state = serve();
    server.use(http.get(`${API}/website-photos`, () => HttpResponse.json({ message: 'Down for a moment.' }, { status: 500 }), { once: true }));
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Try again' }, FIRST));
    await grid();
    expect(cards()).toHaveLength(state.photos.length - 1);
  });

  test('only admins and super admins get here', async () => {
    serve();
    renderWithApp({ route: '/dashboard/website-photos', session: aSession(), me: aMe('worker') });

    expect(await screen.findByRole('heading', { level: 1 }, FIRST)).not.toHaveTextContent('Website photos');
  });
});

describe('uploading', () => {
  test('many at once, in their names’ order, each described by its file’s name', async () => {
    const state = serve({ photos: [LAUGHING] });
    open();
    await grid();

    choose([aFile('10 The band.jpg'), aFile('02 Baptism.png', 'image/png'), aFile('IMG_2041.jpg')]);

    expect(await screen.findByText('3 photos added')).toBeVisible();
    expect(state.sent).toEqual([
      ['upload', { section: 'gallery', description: 'Baptism' }],
      ['upload', { section: 'gallery', description: 'The band' }],
      ['upload', { section: 'gallery', description: '' }],
    ]);
    expect(cards()).toEqual(['Three women laughing', 'Baptism', 'The band', 'Photo 4, no description']);
    expect(screen.getByRole('tab', { name: 'Gallery, 4 photos' })).toBeVisible();
  });

  test('shows how far it is, and says which weren’t added and why, with another try for those it could help', async () => {
    let down = true;
    const state = serve({
      photos: [LAUGHING],
      refuse: { 'The band': () => (down ? HttpResponse.json({ message: 'The photo couldn’t be saved. Try again in a moment.', code: 'image_upload_failed' }, { status: 503 }) : undefined) },
    });
    const { user } = open();
    await grid();

    choose([aFile('01 Baptism.jpg'), aFile('02 The band.jpg'), aFile('03 notes.pdf', 'application/pdf')]);
    expect(await screen.findByRole('progressbar', { name: /^Uploading \d of 3$/ })).toBeInTheDocument();

    const failed = await screen.findByRole('alert');
    expect(failed).toHaveTextContent('2 photos weren’t added');
    expect(within(failed).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      '02 The band.jpg: The photo couldn’t be saved. Try again in a moment.',
      '03 notes.pdf: Not a JPEG, PNG or WebP photo.',
    ]);
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(state.photos).toHaveLength(2);

    down = false;
    await user.click(within(failed).getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(cards()).toEqual(['Three women laughing', 'Baptism', 'The band']));
    // The PDF would only fail again.
    expect(state.sent.filter(([what]) => what === 'upload')).toHaveLength(3);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  test('those past the most a section takes aren’t sent at all', async () => {
    const state = serve({ photos: [LAUGHING, CHOIR], limit: 3 });
    open();
    await grid();

    choose([aFile('01 Baptism.jpg'), aFile('02 The band.jpg')]);

    expect(await screen.findByRole('alert')).toHaveTextContent('02 The band.jpg: The gallery has 3 photos at most. Delete one first.');
    expect(state.sent).toEqual([['upload', { section: 'gallery', description: 'Baptism' }]]);
  });

  test('goes on while another section is looked at, into the one it was for', async () => {
    let go;
    const held = new Promise((resolve) => {
      go = resolve;
    });
    const state = serve();
    server.use(
      http.post(`${API}/website-photos`, async () => {
        await held;
        const { section, description } = lastForm;
        const photo = aManagedPhoto({ id: `new-${description}`, section, description });
        state.photos.push(photo);
        return HttpResponse.json({ data: photo }, { status: 201 });
      }),
    );
    const { user } = open();
    await grid();
    choose([aFile('01 Baptism.jpg'), aFile('02 The band.jpg')]);

    await user.click(screen.getByRole('tab', { name: /^About/ }));
    await grid('About photos');
    expect(screen.getByRole('progressbar', { name: 'Uploading 1 of 2' })).toBeInTheDocument();
    go();

    expect(await screen.findByText('2 photos added')).toBeVisible();
    expect(cards()).toEqual(['The church outside']);
    expect(screen.getByRole('tab', { name: 'Gallery, 6 photos' })).toBeVisible();
  });

  test('asks before leaving the page while photos are still going up', async () => {
    serve();
    server.use(http.post(`${API}/website-photos`, () => new Promise(() => {})));
    const { user, router } = open();
    await grid();
    choose([aFile('01 Baptism.jpg')]);
    await screen.findByRole('progressbar');

    router.navigate('/dashboard/sermons');

    const asked = await screen.findByRole('alertdialog', { name: 'Leave while photos are uploading?' });
    await user.click(within(asked).getByRole('button', { name: 'Stay' }));
    expect(router.state.location.pathname).toBe('/dashboard/website-photos');
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  test('into the album being shown', async () => {
    const state = serve();
    const { user } = open();
    await grid();
    await user.click(screen.getByRole('button', { name: /Show/ }));
    await user.click(await screen.findByRole('option', { name: 'Sundays (1)' }));
    expect(cards()).toEqual(['The choir singing']);
    expect(screen.getByText('New photos go into “Sundays”.')).toBeVisible();

    choose([aFile('01 Baptism.jpg')]);

    await screen.findByText('1 photo added');
    expect(state.sent).toEqual([['upload', { section: 'gallery', description: 'Baptism', album_id: SUNDAYS.id }]]);
    expect(cards()).toEqual(['The choir singing', 'Baptism']);
  });
});

describe('the photos’ order', () => {
  test('moves with the keyboard, showing at once', async () => {
    const state = serve();
    const { user } = open();
    await grid();

    within(card('Three women laughing')).getByRole('button', { name: /^Drag/ }).focus();
    await user.keyboard('{Enter}');
    await screen.findAllByRole('button', { name: /^Insert/ });
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');

    await waitFor(() => expect(state.sent).toHaveLength(1));
    const [, { section, ids }] = state.sent[0];
    expect(section).toBe('gallery');
    expect(ids).toHaveLength(4);
    expect(ids[0]).toBe('photo-2');
    expect(cards()[0]).toBe('The choir singing');
  });

  test('moves from a photo’s menu: earlier, later, or to the start, where the homepage’s photos are', async () => {
    const state = serve();
    const { user } = open();
    await grid();

    await doTo(user, 'A minister speaking', 'Move to the start');
    expect(cards()).toEqual(['A minister speaking', 'Three women laughing', 'The choir singing', 'Photo 4, no description']);
    await doTo(user, 'The choir singing', 'Move earlier');
    await doTo(user, 'Three women laughing', 'Move later');

    await waitFor(() => expect(state.sent).toHaveLength(3));
    expect(cards()).toEqual(['A minister speaking', 'The choir singing', 'Photo 3, no description', 'Three women laughing']);
    expect(state.sent.at(-1)).toEqual(['order', { section: 'gallery', ids: ['photo-4', 'photo-2', 'photo-3', 'photo-1'] }]);

    await user.click(within(card('A minister speaking')).getByRole('button', { name: /^Actions/ }));
    expect((await screen.findAllByRole('menuitem')).map((item) => item.textContent)).not.toContain('Move earlier');
  });

  test('goes back to how it was if it can’t be saved', async () => {
    serve({ refuse: { order: () => HttpResponse.json({ message: 'The order couldn’t be saved.' }, { status: 500 }) } });
    const { user } = open();
    await grid();

    await doTo(user, 'The choir singing', 'Move earlier');

    expect(await screen.findByText('The order couldn’t be saved.')).toBeVisible();
    expect(cards().slice(0, 2)).toEqual(['Three women laughing', 'The choir singing']);
  });
});

describe('one photo', () => {
  test('its words, the part that stays in view, its album, and whether it’s shown', async () => {
    const state = serve();
    const { user } = open();
    await grid();

    await user.click(within(card('Photo 3, no description')).getByText('No description yet'));
    const dialog = await screen.findByRole('dialog', { name: 'Edit photo' });
    expect(within(dialog).getByText('Added by Ada Obi, 28 Dec 2026')).toBeVisible();
    await user.type(within(dialog).getByRole('textbox', { name: 'What it shows' }), 'Two men greeting');
    await user.click(within(dialog).getByRole('button', { name: /Album/ }));
    await user.click(await screen.findByRole('option', { name: 'Sundays' }));
    await user.click(within(dialog).getByRole('switch', { name: 'Show on the website' }));
    const marker = within(dialog).getByRole('slider', { name: 'Part that stays in view, across' });
    fireEvent.change(marker, { target: { value: '55' } });
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(state.sent).toEqual([['change', { id: 'photo-3', description: 'Two men greeting', focus: { x: 55, y: 35 }, album_id: SUNDAYS.id, hidden: true }]]);
    expect(within(card('Two men greeting')).getByText('Hidden')).toBeVisible();
  });

  test('sends only what changed, and what the server says about a field shows there', async () => {
    const state = serve({ refuse: { change: () => HttpResponse.json({ message: 'Invalid', errors: { description: ['Keep the description to 200 characters.'] } }, { status: 422 }) } });
    const { user } = open();
    await grid();
    await doTo(user, 'The choir singing', 'Edit');
    const dialog = await screen.findByRole('dialog', { name: 'Edit photo' });
    const words = within(dialog).getByRole('textbox', { name: 'What it shows' });

    await user.type(words, ' on Sunday');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(await within(dialog).findByText('Keep the description to 200 characters.')).toBeVisible();
    expect(state.sent).toEqual([['change', { id: 'photo-2', description: 'The choir singing on Sunday' }]]);
  });

  test('hides and shows from its menu', async () => {
    const state = serve();
    const { user } = open();
    await grid();

    await doTo(user, 'The choir singing', 'Hide');
    await waitFor(() => expect(within(card('The choir singing')).getByText('Hidden')).toBeVisible());
    await doTo(user, 'A minister speaking', 'Show');
    await waitFor(() => expect(within(card('A minister speaking')).queryByText('Hidden')).not.toBeInTheDocument());

    expect(state.sent).toEqual([
      ['change', { id: 'photo-2', hidden: true }],
      ['change', { id: 'photo-4', hidden: false }],
    ]);
  });

  test('is deleted only once that’s confirmed', async () => {
    const state = serve();
    const { user } = open();
    await grid();

    await doTo(user, 'The choir singing', 'Delete');
    const asked = await screen.findByRole('alertdialog', { name: 'Delete this photo?' });
    expect(state.sent).toEqual([]);
    await user.click(within(asked).getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(cards()).toEqual(['Three women laughing', 'Photo 2, no description', 'A minister speaking']));
    expect(state.sent).toEqual([['delete', ['photo-2']]]);
  });
});

describe('several photos', () => {
  test('are ticked, then hidden or shown together', async () => {
    const state = serve();
    const { user } = open();
    await grid();

    await tick(user, 'Three women laughing');
    await tick(user, 'A minister speaking');
    const bar = screen.getByRole('region', { name: 'Selected photos' });
    expect(within(bar).getByText('2 photos selected')).toBeVisible();
    await user.click(within(bar).getByRole('button', { name: 'Hide' }));

    expect(await screen.findByText('2 photos hidden')).toBeVisible();
    expect(state.sent).toEqual([['bulk', { ids: ['photo-1', 'photo-4'], hidden: true }]]);
    expect(within(bar).queryByText(/selected/)).not.toBeInTheDocument();

    await tick(user, 'Three women laughing');
    await tick(user, 'A minister speaking');
    await user.click(within(bar).getByRole('button', { name: 'Show' }));
    await waitFor(() => expect(state.sent.at(-1)).toEqual(['bulk', { ids: ['photo-1', 'photo-4'], hidden: false }]));
  });

  test('go into an album, a new one if there isn’t the right one', async () => {
    const state = serve();
    const { user } = open();
    await grid();

    await user.click(screen.getByRole('checkbox', { name: 'Select all' }));
    await user.click(screen.getByRole('button', { name: 'Add to an album' }));
    let dialog = await screen.findByRole('dialog', { name: 'Add 4 photos to an album' });
    await user.click(within(dialog).getByRole('radio', { name: 'Sundays' }));
    await user.click(within(dialog).getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(state.sent).toEqual([['bulk', { ids: ['photo-1', 'photo-2', 'photo-3', 'photo-4'], album_id: SUNDAYS.id }]]));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());

    await tick(user, 'The choir singing');
    await user.click(screen.getByRole('button', { name: 'Add to an album' }));
    dialog = await screen.findByRole('dialog', { name: 'Add 1 photo to an album' });
    await user.click(within(dialog).getByRole('radio', { name: 'A new album' }));
    await user.type(within(dialog).getByRole('textbox', { name: 'Its name' }), 'Christmas');
    await user.click(within(dialog).getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(within(card('The choir singing')).getByText('Christmas')).toBeVisible());
    expect(state.sent.slice(1)).toEqual([
      ['add album', 'Christmas'],
      ['bulk', { ids: ['photo-2'], album_id: 'album-Christmas' }],
    ]);
  });

  test('are deleted together once that’s confirmed', async () => {
    const state = serve();
    const { user } = open();
    await grid();

    await tick(user, 'Three women laughing');
    await tick(user, 'The choir singing');
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    const asked = await screen.findByRole('alertdialog', { name: 'Delete 2 photos?' });
    await user.click(within(asked).getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(cards()).toHaveLength(2));
    expect(state.sent).toEqual([['delete', ['photo-1', 'photo-2']]]);
  });
});

describe('finding photos', () => {
  test('by album, without one, hidden, or still needing a description', async () => {
    serve();
    const { user } = open();
    await grid();
    const show = async (option) => {
      await user.click(screen.getByRole('button', { name: /Show/ }));
      await user.click(await screen.findByRole('option', { name: option }));
    };

    await show('Hangout 2026 (1)');
    expect(cards()).toEqual(['Three women laughing']);
    await show('Not in an album (2)');
    expect(cards()).toEqual(['Photo 1, no description', 'A minister speaking']);
    await show('Hidden (1)');
    expect(cards()).toEqual(['A minister speaking']);
    await show('Needs a description (1)');
    expect(cards()).toEqual(['Photo 1, no description']);
    await show('All photos (4)');
    expect(cards()).toHaveLength(4);
  });

  test('what’s ticked and no longer shown is let go of, so nothing unseen is ever changed', async () => {
    serve();
    const { user } = open();
    await grid();
    await tick(user, 'Three women laughing');

    await user.click(screen.getByRole('button', { name: /Show/ }));
    await user.click(await screen.findByRole('option', { name: 'Sundays (1)' }));

    expect(screen.queryByText('1 photo selected')).not.toBeInTheDocument();
  });
});

describe('albums', () => {
  test('are added, renamed, put in order and deleted', async () => {
    const state = serve();
    const { user } = open();
    await grid();
    await user.click(screen.getByRole('button', { name: 'Albums' }));
    const dialog = await screen.findByRole('dialog', { name: 'Albums' });
    const names = () => within(within(dialog).getByRole('list', { name: 'Albums' })).getAllByRole('listitem').map((item) => item.dataset.name);
    const choose = async (name, action) => {
      await user.click(within(dialog).getByRole('button', { name: `Actions for ${name}` }));
      await user.click(await screen.findByRole('menuitem', { name: action }));
    };
    expect(names()).toEqual(['Hangout 2026', 'Sundays']);

    const field = within(dialog).getByRole('textbox', { name: 'New album' });
    await user.type(field, 'Sundays{Enter}');
    expect(await within(dialog).findByText('There’s already an album with that name.')).toBeVisible();
    await user.clear(field);
    await user.type(field, 'Christmas{Enter}');
    await waitFor(() => expect(names()).toEqual(['Hangout 2026', 'Sundays', 'Christmas']));
    expect(field).toHaveValue('');

    await choose('Sundays', 'Move up');
    await waitFor(() => expect(names()).toEqual(['Sundays', 'Hangout 2026', 'Christmas']));

    await choose('Sundays', 'Rename');
    const name = await within(dialog).findByRole('textbox', { name: 'New name for Sundays' });
    await user.clear(name);
    await user.type(name, 'Sunday services{Enter}');
    await waitFor(() => expect(names()).toEqual(['Sunday services', 'Hangout 2026', 'Christmas']));

    await choose('Hangout 2026', 'Delete');
    const asked = await screen.findByRole('alertdialog', { name: 'Delete the album “Hangout 2026”?' });
    expect(asked).toHaveTextContent('Its photo stays in the gallery.');
    await user.click(within(asked).getByRole('button', { name: 'Delete the album' }));
    await waitFor(() => expect(names()).toEqual(['Sunday services', 'Christmas']));

    expect(state.sent.map(([what]) => what)).toEqual(['add album', 'add album', 'order albums', 'rename album', 'delete album']);
    expect(state.photos).toHaveLength(5);
  });
});
