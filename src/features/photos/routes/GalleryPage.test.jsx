import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { paginated, somePhotos } from '@/test/fixtures';
import { renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// The gallery's own page and its viewer (ADR 0063).
const FIRST = { timeout: 10_000 };
const HANGOUT = { id: '01jalbum000000000000hangou', name: 'Hangout 2026', count: 2 };

afterEach(() => {
  delete navigator.share;
});

/** The API with these gallery photos, 24 a page; `inAlbum` are the ids in Hangout 2026. */
function serveGallery(photos, { inAlbum = [] } = {}) {
  const asked = [];
  server.use(
    http.get(`${API}/public/gallery`, ({ request }) => {
      const { searchParams } = new URL(request.url);
      asked.push(searchParams.toString());
      const album = searchParams.get('album');
      let list = photos;
      if (album) list = album === HANGOUT.id ? photos.filter((photo) => inAlbum.includes(photo.id)) : [];
      const page = Number(searchParams.get('page') ?? 1);
      return HttpResponse.json(
        paginated(list.slice((page - 1) * 24, page * 24), { current_page: page, last_page: Math.max(1, Math.ceil(list.length / 24)), per_page: 24, total: list.length }),
      );
    }),
    http.get(`${API}/public/gallery/albums`, () => HttpResponse.json({ data: inAlbum.length > 0 ? [HANGOUT] : [] })),
    http.get(`${API}/public/gallery/:photo`, ({ params }) => {
      const photo = photos.find(({ id }) => id === params.photo);
      return photo ? HttpResponse.json({ data: photo }) : HttpResponse.json({ message: 'Not found.', code: 'not_found' }, { status: 404 });
    }),
  );
  return asked;
}

const tiles = () => within(screen.getByRole('list', { name: 'Photos' })).getAllByRole('button');
const viewer = () => screen.getByRole('dialog');
const searchOf = (router) => new URLSearchParams(router.state.location.search);

/** Opens the page at a photo, waiting for the viewer. */
async function openAt(route, options) {
  const app = renderWithApp({ route, ...options });
  await screen.findByRole('dialog', {}, FIRST);
  return app;
}

describe('the gallery page', () => {
  test('shows the photos and loads more', async () => {
    serveGallery(somePhotos(30));
    const { user } = renderWithApp({ route: '/gallery' });

    expect(await screen.findByRole('heading', { level: 1, name: 'Gallery' }, FIRST)).toBeInTheDocument();
    await screen.findByRole('button', { name: 'Gallery photo 1' });
    await waitFor(() => expect(document.title).toMatch(/^Gallery/));

    await user.click(screen.getByRole('button', { name: 'Show more photos' }));
    await screen.findByRole('button', { name: 'Gallery photo 30' });
    expect(tiles()).toHaveLength(30);
    expect(screen.queryByRole('button', { name: 'Show more photos' })).not.toBeInTheDocument();
  });

  test('its albums filter it, and the address keeps the choice', async () => {
    serveGallery(somePhotos(5), { inAlbum: ['gallery-photo-002', 'gallery-photo-004'] });
    const { user, router } = renderWithApp({ route: '/gallery' });

    const albums = await screen.findByRole('navigation', { name: 'Albums' }, FIRST);
    expect(within(albums).getByRole('link', { name: 'All photos' })).toHaveAttribute('aria-current', 'true');
    await user.click(within(albums).getByRole('link', { name: 'Hangout 2026, 2 photos' }));

    await waitFor(() => expect(tiles()).toHaveLength(2));
    expect(searchOf(router).get('album')).toBe(HANGOUT.id);
    expect(within(albums).getByRole('link', { name: /Hangout 2026/ })).toHaveAttribute('aria-current', 'true');
  });

  test('without photos it says so, and an album that’s gone leads back to them all', async () => {
    serveGallery([]);
    const { unmount } = renderWithApp({ route: '/gallery' });
    expect(await screen.findByRole('heading', { level: 2, name: 'No photos yet' }, FIRST)).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Albums' })).not.toBeInTheDocument();
    unmount();

    serveGallery(somePhotos(3));
    renderWithApp({ route: '/gallery?album=01jgone' });
    expect(await screen.findByRole('heading', { level: 2, name: 'No photos here' }, FIRST)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See all photos' })).toHaveAttribute('href', '/gallery');
  });

  test('while it loads, rows of placeholders keep the photos’ room', async () => {
    server.use(http.get(`${API}/public/gallery`, () => new Promise(() => {})));
    renderWithApp({ route: '/gallery' });

    await screen.findByRole('heading', { level: 1, name: 'Gallery' }, FIRST);
    expect(document.querySelector('[data-photo-wall][aria-hidden="true"]')).not.toBeNull();
  });

  test('when it can’t load, it says so and tries again', async () => {
    server.use(http.get(`${API}/public/gallery`, () => HttpResponse.json({ message: 'Down.', code: 'server_error' }, { status: 503 })));
    const { user } = renderWithApp({ route: '/gallery' });

    const retry = await screen.findByRole('button', { name: 'Try again' }, FIRST);
    serveGallery(somePhotos(2));
    await user.click(retry);
    expect(await screen.findByRole('button', { name: 'Gallery photo 2' })).toBeInTheDocument();
  });
});

describe('the viewer', () => {
  test('opens at the photo, moves with the arrow keys, and closes back to where it was', async () => {
    serveGallery(somePhotos(5));
    const { user, router } = renderWithApp({ route: '/gallery' });
    const opener = await screen.findByRole('button', { name: 'Gallery photo 2' }, FIRST);

    await user.click(opener);
    expect(await screen.findByRole('dialog', { name: 'Photos' })).toBeInTheDocument();
    expect(viewer()).toHaveTextContent('02 / 05');
    expect(searchOf(router).get('photo')).toBe('gallery-photo-002');

    await user.keyboard('{ArrowRight}');
    await waitFor(() => expect(viewer()).toHaveTextContent('03 / 05'));
    expect(within(viewer()).getByText('Photo 3 of 5: Gallery photo 3')).toHaveAttribute('aria-live', 'polite');
    expect(searchOf(router).get('photo')).toBe('gallery-photo-003');

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(searchOf(router).has('photo')).toBe(false);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Gallery photo 2' })).toHaveFocus());
  });

  test('the browser’s Back closes it, as a phone’s does', async () => {
    serveGallery(somePhotos(5));
    const { user, router } = renderWithApp({ route: '/gallery' });
    await user.click(await screen.findByRole('button', { name: 'Gallery photo 2' }, FIRST));
    await screen.findByRole('dialog');
    await user.keyboard('{ArrowRight}{ArrowRight}');

    await act(() => router.navigate(-1));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(router.state.location.pathname).toBe('/gallery');
  });

  test('Escape pressed twice closes it once, and doesn’t leave the page', async () => {
    serveGallery(somePhotos(5));
    const { user, router } = renderWithApp({ route: '/forms' });
    await act(() => router.navigate('/gallery'));
    await user.click(await screen.findByRole('button', { name: 'Gallery photo 2' }, FIRST));
    await screen.findByRole('dialog');

    await user.keyboard('{Escape}{Escape}{ArrowRight}');

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(router.state.location.pathname).toBe('/gallery');
  });

  test('stops at both ends', async () => {
    serveGallery(somePhotos(2));
    const { user } = await openAt('/gallery?photo=gallery-photo-001');

    const previous = await within(viewer()).findByRole('button', { name: 'Previous photo' });
    const next = within(viewer()).getByRole('button', { name: 'Next photo' });
    expect(previous).toHaveAttribute('aria-disabled', 'true');
    await user.click(previous);
    await user.keyboard('{ArrowLeft}');
    expect(viewer()).toHaveTextContent('01 / 02');

    await user.click(next);
    await waitFor(() => expect(viewer()).toHaveTextContent('02 / 02'));
    expect(next).toHaveAttribute('aria-disabled', 'true');
    expect(previous).not.toHaveAttribute('aria-disabled');
  });

  test('loads the next ones before it runs out', async () => {
    const asked = serveGallery(somePhotos(30));
    const { user } = await openAt('/gallery?photo=gallery-photo-022');

    await waitFor(() => expect(asked).toContain('page=2'));
    await waitFor(() => expect(within(viewer()).getByRole('button', { name: 'Gallery photo 30' })).toBeInTheDocument());
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
    await waitFor(() => expect(viewer()).toHaveTextContent('25 / 30'));
  });

  test('the strip shows which photo it is, and a press goes to another', async () => {
    serveGallery(somePhotos(5));
    const { user } = await openAt('/gallery?photo=gallery-photo-001');

    const strip = await within(viewer()).findByRole('list', { name: 'All photos' });
    expect(within(strip).getByRole('button', { current: true })).toHaveAccessibleName('Gallery photo 1');
    // One stop for the keyboard, however many photos there are.
    expect(within(strip).getAllByRole('button').filter((thumb) => thumb.tabIndex === 0)).toHaveLength(1);

    await user.click(within(strip).getByRole('button', { name: 'Gallery photo 4' }));
    await waitFor(() => expect(viewer()).toHaveTextContent('04 / 05'));
  });

  test('a swipe goes to the next photo, a nudge doesn’t', async () => {
    serveGallery(somePhotos(5));
    await openAt('/gallery?photo=gallery-photo-002');
    const stage = await waitFor(() => {
      const found = viewer().querySelector('[data-photo-stage]');
      expect(found).not.toBeNull();
      return found;
    });
    const swipe = (from, to) => {
      const touch = { pointerId: 1, pointerType: 'touch', isPrimary: true, clientY: 100 };
      fireEvent.pointerDown(stage, { ...touch, clientX: from });
      fireEvent.pointerMove(stage, { ...touch, clientX: (from + to) / 2 });
      fireEvent.pointerMove(stage, { ...touch, clientX: to });
      fireEvent.pointerUp(stage, { ...touch, clientX: to });
    };

    swipe(200, 188);
    expect(viewer()).toHaveTextContent('02 / 05');
    swipe(300, 60);
    await waitFor(() => expect(viewer()).toHaveTextContent('03 / 05'));
    swipe(60, 300);
    await waitFor(() => expect(viewer()).toHaveTextContent('02 / 05'));
  });

  test('shares a photo’s own link with the device’s own menu', async () => {
    serveGallery(somePhotos(3));
    const share = vi.fn(() => Promise.resolve());
    navigator.share = share;
    const { user } = await openAt('/gallery?photo=gallery-photo-002');

    await user.click(await within(viewer()).findByRole('button', { name: 'Share this photo' }));

    expect(share).toHaveBeenCalledExactlyOnceWith({ title: 'Gallery photo 2', url: `${window.location.origin}/gallery?photo=gallery-photo-002` });
  });

  test('where the device has no such menu, the link is copied, and it says so', async () => {
    serveGallery(somePhotos(3));
    const { user } = await openAt('/gallery?photo=gallery-photo-002');

    await user.click(await within(viewer()).findByRole('button', { name: 'Share this photo' }));

    expect(await within(viewer()).findByText('Link copied')).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe(`${window.location.origin}/gallery?photo=gallery-photo-002`);
  });

  test('a shared link opens a photo further on than the first page', async () => {
    serveGallery(somePhotos(60));
    const { user } = await openAt('/gallery?photo=gallery-photo-050');

    expect(await within(viewer()).findByText(/: Gallery photo 50$/)).toBeInTheDocument();
    await user.keyboard('{ArrowRight}');
    expect(await within(viewer()).findByText(/: Gallery photo 1$/)).toBeInTheDocument();
  });

  test('a shared link to a photo no longer there opens the gallery and says so', async () => {
    serveGallery(somePhotos(3));
    const { router } = renderWithApp({ route: '/gallery?photo=long-gone' });

    expect(await screen.findByText('That photo isn’t in the gallery any more.', {}, FIRST)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(searchOf(router).has('photo')).toBe(false);
    expect(tiles()).toHaveLength(3);
  });
});
