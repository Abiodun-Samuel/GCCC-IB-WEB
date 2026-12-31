import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { aChurchProfile, anEventCard, aSermonCard, paginated, someWebsitePhotos } from '@/test/fixtures';
import { renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Phase H: the old homepage restored, with the GCCC Hangout 2026 page's hero.
// The homepage's chunks are large (framer-motion, the sections): its first wait allows for a busy, parallel run.
const FIRST = { timeout: 10_000 };
const withProfile = (data) =>
  server.use(http.get(`${API}/church/profile`, () => HttpResponse.json({ data })));
/** The website with photos in its sections (ADR 0063); `total`: how many the gallery has in all. */
const withPhotos = (counts) =>
  server.use(http.get(`${API}/public/website-photos`, () => HttpResponse.json({ data: someWebsitePhotos(counts) })));

afterEach(() => vi.unstubAllGlobals());

describe('HomePage', () => {
  test('the hero: the church’s name, the old headline and words, its facts and two ways in', async () => {
    withProfile(
      aChurchProfile({
        name: 'Glory Christian Community Church, Ibadan',
        address: '13 Ayo Oluwole Street',
        city: 'Ibadan',
        state: 'Oyo',
        contact_phone: '+2347068727719',
      }),
    );
    renderWithApp({ route: '/' });

    const hero = await screen.findByRole('region', { name: 'Where God Meets With His People' }, FIRST);
    expect(await within(hero).findByText('Glory Christian Community Church, Ibadan')).toBeInTheDocument();
    expect(
      within(hero).getByText('A vibrant family rooted and growing in the Grace and Knowledge of God.'),
    ).toBeInTheDocument();
    expect(within(hero).getByText('13 Ayo Oluwole Street')).toBeInTheDocument();
    expect(within(hero).getByText('0706 872 7719')).toBeInTheDocument();
    expect(within(hero).getByRole('link', { name: 'Join Our Community' })).toHaveAttribute(
      'href',
      '#visit',
    );
    expect(within(hero).getByRole('link', { name: 'Who We Are' })).toHaveAttribute('href', '#about');
  });

  test('until the church’s details load, nothing stands in for its logo or its words but placeholders', async () => {
    server.use(http.get(`${API}/church/profile`, () => new Promise(() => {})));
    renderWithApp({ route: '/' });

    const about = await screen.findByRole('region', { name: 'A Family on Mission' }, FIRST);
    await waitFor(() => expect(document.getElementById('gallery-title')).toBeNull());
    expect(document.querySelectorAll('img[src^="/images/logo/"]')).toHaveLength(0);
    // The hero's and About's places for photos wait too: with none, they'd show the logo.
    expect(document.querySelector('[data-hero-collage] img')).toBeNull();
    expect(document.querySelector('[data-about-frame] img')).toBeNull();
    // About's words: the church's own may be on their way, so not the old site's meanwhile.
    expect(about.querySelector('[data-story-skeleton]')).toHaveAttribute('aria-hidden', 'true');
    expect(about.querySelector('svg text')).toBeNull();
    expect(within(about).queryByText(/is a growing community/)).not.toBeInTheDocument();
    // What isn't the church's to change is there from the start.
    expect(within(about).getByRole('link', { name: 'More about us' })).toBeInTheDocument();
  });

  test('ends with the footer: where the church is and the newsletter once, and no contact form (owner, 2026-12-30)', async () => {
    withProfile(aChurchProfile({ address: '13 Ayo Oluwole Street', city: 'Ibadan' }));
    renderWithApp({ route: '/' });

    const footer = await screen.findByRole('contentinfo', {}, FIRST);
    expect(await within(footer).findByRole('link', { name: 'Contact us' }, FIRST)).toHaveAttribute('href', '/contact');
    expect(await within(footer).findByTitle(/on Google Maps$/)).toBeInTheDocument();
    expect(document.querySelectorAll('iframe')).toHaveLength(1);
    expect(screen.getAllByRole('heading', { name: 'Get Our Newsletter' })).toHaveLength(1);
    expect(screen.queryByRole('heading', { name: 'Send us a message' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send message' })).not.toBeInTheDocument();
  });

  test('when the church’s details can’t load, the hero has no empty facts', async () => {
    server.use(http.get(`${API}/church/profile`, () => HttpResponse.json({ message: 'Down.', code: 'server_error' }, { status: 503 })));
    renderWithApp({ route: '/' });

    const hero = await screen.findByRole('region', { name: 'Where God Meets With His People' }, FIRST);
    // The app's name stands in for the church's.
    expect(within(hero).getByText('GCCC Ibadan')).toBeInTheDocument();
    await waitFor(() => expect(hero.querySelector('[data-hero-facts-loading]')).toBeNull(), FIRST);
    expect(within(hero).queryByRole('list')).not.toBeInTheDocument();
  });

  test('while the church’s details load, the facts keep their room, so nothing jumps', async () => {
    server.use(http.get(`${API}/church/profile`, () => new Promise(() => {})));
    renderWithApp({ route: '/' });

    const hero = await screen.findByRole('region', { name: 'Where God Meets With His People' }, FIRST);
    const placeholder = hero.querySelector('[data-hero-facts-loading]');
    expect(placeholder).not.toBeNull();
    expect(placeholder).toHaveAttribute('aria-hidden', 'true');
    expect(placeholder.children).toHaveLength(2);
  });

  test('every old section is there; events, sermons and the gallery wait for something to show', async () => {
    renderWithApp({ route: '/' });

    expect(await screen.findByRole('heading', { level: 2, name: 'A Family on Mission' }, FIRST)).toBeInTheDocument();
    expect(document.getElementById('about')).not.toBeNull();
    expect(screen.getByRole('region', { name: 'Ask, pray and share' })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Every Face, Every Story' })).not.toBeInTheDocument());
    expect(screen.queryByRole('link', { name: 'Gallery' })).not.toBeInTheDocument();
    expect(document.getElementById('events')).toBeNull();
    expect(document.getElementById('media')).toBeNull();
    expect(document.querySelector('a[href="#events"], a[href="#media"]')).toBeNull();
  });

  test('the hero shows its photos in three staggered columns, the third from 640px', async () => {
    withPhotos({ hero: 12 });
    renderWithApp({ route: '/' });

    const hero = await screen.findByRole('region', { name: 'Where God Meets With His People' }, FIRST);
    expect(await within(hero).findByRole('img', { name: 'Hero photo 1' })).toBeInTheDocument();
    const columns = hero.querySelectorAll('[data-hero-column]');
    expect(columns).toHaveLength(3);
    expect([...columns].map((column) => column.querySelectorAll('img:not([aria-hidden])').length)).toEqual([4, 4, 4]);
    expect(columns[2]).toHaveClass('hidden', 'sm:flex');
  });

  test('About shows its own photos', async () => {
    withPhotos({ about: 3 });
    renderWithApp({ route: '/' });

    const about = await screen.findByRole('region', { name: 'A Family on Mission' }, FIRST);
    expect(await within(about).findByRole('img', { name: 'About photo 1' })).toBeInTheDocument();
  });

  test('one gallery: a wall of the first photos, the way to them all, and a Gallery link', async () => {
    withPhotos({ gallery: 12, total: 17 });
    renderWithApp({ route: '/' });

    const gallery = await screen.findByRole('region', { name: 'Every Face, Every Story' }, FIRST);
    const wall = await within(gallery).findByRole('list', { name: 'Photos from the gallery' });
    expect(within(wall).getAllByRole('button').length).toBeGreaterThanOrEqual(6);
    for (const link of within(gallery).getAllByRole('link', { name: 'See all 17 photos' })) expect(link).toHaveAttribute('href', '/gallery');
    expect(document.querySelectorAll('[data-photo-wall]')).toHaveLength(1);
    for (const link of screen.getAllByRole('link', { name: 'Gallery' })) expect(link).toHaveAttribute('href', '/gallery');
  });

  test('a photo opens large over the homepage, on through the whole gallery, and closes back to it', async () => {
    const all = someWebsitePhotos({ gallery: 17 }).gallery;
    withPhotos({ gallery: 12, total: 17 });
    server.use(http.get(`${API}/public/gallery`, () => HttpResponse.json(paginated(all, { per_page: 24 }))));
    const { user, router } = renderWithApp({ route: '/#about' });
    const tile = await screen.findByRole('button', { name: 'Gallery photo 3' }, FIRST);

    await user.click(tile);
    const viewer = await screen.findByRole('dialog', { name: 'Photos' });
    expect(viewer).toHaveTextContent('03 / 17');
    // The section they came by stays in the address, so closing doesn't jump to it.
    expect(router.state.location.hash).toBe('#about');
    expect(await within(viewer).findByRole('button', { name: 'Gallery photo 17' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(router.state.location.pathname).toBe('/');
    await waitFor(() => expect(tile).toHaveFocus());
  });

  test('while the photos load, the hero, About and the gallery keep their room', async () => {
    server.use(http.get(`${API}/public/website-photos`, () => new Promise(() => {})));
    renderWithApp({ route: '/' });

    const hero = await screen.findByRole('region', { name: 'Where God Meets With His People' }, FIRST);
    expect(hero.querySelector('[data-hero-collage] .animate-pulse')).not.toBeNull();
    expect(screen.getByRole('region', { name: 'A Family on Mission' }).querySelector('[data-about-frame] .animate-pulse')).not.toBeNull();
    const gallery = screen.getByRole('region', { name: 'Every Face, Every Story' });
    expect(gallery.querySelector('[data-photo-wall][aria-hidden="true"]')).not.toBeNull();
    expect(within(gallery).queryByRole('link')).not.toBeInTheDocument();
    // Its links in the header and footer hold their place too, so nothing beside them moves.
    expect(screen.getAllByRole('link', { name: 'Gallery' }).length).toBeGreaterThanOrEqual(2);
  });

  test('when the photos can’t load, the hero and About show the church’s logo and there’s no gallery', async () => {
    server.use(http.get(`${API}/public/website-photos`, () => HttpResponse.json({ message: 'Down.', code: 'server_error' }, { status: 503 })));
    renderWithApp({ route: '/' });

    const hero = await screen.findByRole('region', { name: 'Where God Meets With His People' }, FIRST);
    await waitFor(() => expect(hero.querySelector('[data-hero-collage] img')).not.toBeNull(), FIRST);
    expect(screen.queryByRole('region', { name: 'Every Face, Every Story' })).not.toBeInTheDocument();
  });

  test('only one photo loads at once, the hero’s', async () => {
    withPhotos();
    renderWithApp({ route: '/' });
    await screen.findByRole('img', { name: 'Hero photo 1' }, FIRST);

    expect(document.querySelectorAll('img[fetchpriority="high"]')).toHaveLength(1);
  });

  test('the quick actions open the church’s own forms, each at its tab', async () => {
    renderWithApp({ route: '/' });

    const actions = await screen.findByRole('region', { name: 'Ask, pray and share' }, FIRST);
    const links = within(actions).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/forms?tab=question',
      '/forms?tab=prayer',
      '/forms?tab=testimony',
    ]);
    for (const link of links) expect(link).not.toHaveAttribute('target');
  });

  test('the header and footer lead to the forms page, in the same tab', async () => {
    renderWithApp({ route: '/' });
    await screen.findByRole('region', { name: 'Ask, pray and share' }, FIRST);

    const forms = screen.getAllByRole('link', { name: 'Forms' });
    expect(forms.length).toBeGreaterThanOrEqual(2);
    for (const link of forms) {
      expect(link).toHaveAttribute('href', '/forms');
      expect(link).not.toHaveAttribute('target');
    }
  });

  test('the hero’s buttons take the visitor, and the keyboard’s focus, to their section', async () => {
    renderWithApp({ route: '/' });
    await userEvent.click(await screen.findByRole('link', { name: 'Join Our Community' }, FIRST));
    expect(document.activeElement).toBe(document.getElementById('visit'));

    await userEvent.click(screen.getByRole('link', { name: 'Who We Are' }));
    expect(document.activeElement).toBe(document.getElementById('about'));
  });

  test.each([
    ['a section that arrives on the way doesn’t leave the visitor short of theirs', false, 2],
    ['once they scroll by themselves, nothing takes them back', true, 1],
  ])('%s', async (_, scrolls, trips) => {
    let arrive;
    const arrival = new Promise((resolve) => {
      arrive = resolve;
    });
    server.use(
      http.get(`${API}/public/events`, async () => {
        await arrival;
        return HttpResponse.json({ data: [anEventCard()] });
      }),
    );
    const { user } = renderWithApp({ route: '/' });
    const link = await screen.findByRole('link', { name: 'Join Our Community' }, FIRST);
    // The rest of the page has settled: with no photos, the gallery’s room is gone. Only the events are still to come.
    await waitFor(() => expect(document.getElementById('gallery-title')).toBeNull());
    const visit = document.getElementById('visit');
    visit.scrollIntoView = vi.fn();

    await user.click(link);
    expect(visit.scrollIntoView).toHaveBeenCalledTimes(1);
    if (scrolls) window.dispatchEvent(new WheelEvent('wheel'));
    // The events come above it, and push it down.
    arrive();
    await screen.findByText('Carol Night', {}, FIRST);
    await waitFor(() => expect(visit.scrollIntoView).toHaveBeenCalledTimes(trips));
  });

  test('About’s faint watermark, the church’s short name, is as wide as it is long, so it isn’t cut off', async () => {
    withProfile(aChurchProfile({ short_name: 'Glory Christian Community Church' }));
    renderWithApp({ route: '/' });
    await screen.findByText('Glory Christian Community Church', { selector: 'text' }, FIRST);

    const watermark = document.querySelector('#about svg text').closest('svg');
    const width = Number(watermark.getAttribute('viewBox').split(' ')[2]);
    expect(width).toBeGreaterThanOrEqual('Glory Christian Community Church'.length * 110);
  });

  test('the featured events: the next in a spotlight, the others as rows, and an Events link', async () => {
    server.use(
      http.get(`${API}/public/events`, () =>
        HttpResponse.json({
          data: [
            anEventCard(),
            anEventCard({ id: '01JEVENT000000000000000002', slug: 'prayer-walk-x1', title: 'Prayer Walk', starts_at: '2026-12-27T07:00:00Z', ends_at: '2026-12-27T09:00:00Z' }),
          ],
        }),
      ),
    );
    renderWithApp({ route: '/' });

    const events = await screen.findByRole('region', { name: 'Coming Up' }, FIRST);
    expect(within(events).getByRole('heading', { level: 3, name: 'Carol Night' })).toBeInTheDocument();
    expect(within(events).getByRole('link', { name: 'Register for Carol Night' })).toHaveAttribute('href', '/events/carol-night-ab12cd');
    expect(within(events).getByRole('link', { name: /Prayer Walk/ })).toHaveAttribute('href', '/events/prayer-walk-x1');
    expect(within(events).queryAllByRole('article')).toHaveLength(1);
    expect(screen.getAllByRole('link', { name: 'Events' }).length).toBeGreaterThan(0);
  });

  test('no featured events: no events section and no Events link', async () => {
    renderWithApp({ route: '/' });

    await screen.findByRole('region', { name: 'Ask, pray and share' }, FIRST);
    expect(document.getElementById('events')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Events' })).not.toBeInTheDocument();
  });

  test('the spotlight’s buttons are named for what they say, and a long title wraps', async () => {
    server.use(http.get(`${API}/public/events`, () => HttpResponse.json({ data: [anEventCard(), anEventCard({ id: '01JEVENT000000000000000002', slug: 'b', title: 'Second' })] })));
    renderWithApp({ route: '/' });

    const events = await screen.findByRole('region', { name: 'Coming Up', exact: true }, FIRST);
    expect(within(events).getByRole('link', { name: 'See the details of Carol Night' })).toBeInTheDocument();
    expect(within(events).getByRole('heading', { level: 3, name: 'Carol Night' })).toHaveClass('break-words');
    // Its one column on phones may shrink to the screen (minmax(0, 1fr)): a grid's own column
    // would widen to the title's longest word, past a 320px screen (the responsive check).
    expect(within(events).getByRole('article', { name: 'Carol Night' })).toHaveClass('grid-cols-1');
    expect(within(events).getByText('Second')).toHaveClass('basis-full');
  });

  test('arriving at /#events hands the events the focus once they’ve loaded', async () => {
    server.use(http.get(`${API}/public/events`, () => HttpResponse.json({ data: [anEventCard()] })));
    renderWithApp({ route: '/#events' });

    await waitFor(() => expect(document.activeElement).toBe(document.getElementById('events')), FIRST);
  });
  test('shows the sermons after the events, the first large, with a Sermons link', async () => {
    server.use(
      http.get(`${API}/public/events`, () => HttpResponse.json({ data: [anEventCard()] })),
      http.get(`${API}/public/sermons/highlights`, () =>
        HttpResponse.json({
          data: [
            aSermonCard(),
            aSermonCard({ video_id: 'rootedGrnd1', title: 'Rooted and grounded', group: null }),
            aSermonCard({ video_id: 'faithMoves1', title: 'Faith that moves mountains' }),
          ],
        }),
      ),
    );
    renderWithApp({ route: '/' });

    const sermons = await screen.findByRole('region', { name: 'Latest Sermons' }, FIRST);
    const events = screen.getByRole('region', { name: 'Coming Up', exact: true });
    expect(events.compareDocumentPosition(sermons) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(sermons).getAllByRole('article')).toHaveLength(1);
    expect(within(sermons).getByRole('heading', { level: 3, name: 'Grace upon grace' })).toHaveClass('break-words');
    expect(within(sermons).getByRole('link', { name: 'Watch now, Grace upon grace' })).toHaveAttribute('href', '/sermons/graceUpon01');
    expect(within(sermons).getByRole('link', { name: /^Rooted and grounded/ })).toHaveAttribute('href', '/sermons/rootedGrnd1');
    expect(within(sermons).getByRole('link', { name: /^Faith that moves mountains/ })).toHaveAttribute('href', '/sermons/faithMoves1');
    expect(within(sermons).getByRole('link', { name: 'All sermons' })).toHaveAttribute('href', '/sermons');
    expect(screen.getAllByRole('link', { name: 'Sermons' })[0]).toHaveAttribute('href', '/sermons');
  });

  test('no sermons: no sermons section, but the header and footer still link to Sermons (phase O)', async () => {
    renderWithApp({ route: '/' });

    await screen.findByRole('region', { name: 'Ask, pray and share' }, FIRST);
    expect(document.getElementById('sermons')).toBeNull();
    const links = screen.getAllByRole('link', { name: 'Sermons' });
    expect(links.length).toBeGreaterThanOrEqual(2);
    for (const link of links) expect(link).toHaveAttribute('href', '/sermons');
  });

  test('Sermons is in the header before the sermons have loaded (phase O, item 11)', async () => {
    server.use(http.get(`${API}/public/sermons/highlights`, () => new Promise(() => {})));
    renderWithApp({ route: '/' });

    const menu = await screen.findByRole('navigation', { name: 'Main' }, FIRST);
    expect(within(menu).getAllByRole('link', { name: 'Sermons' })[0]).toHaveAttribute('href', '/sermons');
  });

  test('arriving at /#sermons hands the sermons the focus once they’ve loaded', async () => {
    server.use(http.get(`${API}/public/sermons/highlights`, () => HttpResponse.json({ data: [aSermonCard()] })));
    renderWithApp({ route: '/#sermons' });

    await waitFor(() => expect(document.activeElement).toBe(document.getElementById('sermons')), FIRST);
  });
  test('About takes the hero’s colour in both modes, so the two read as one canvas', async () => {
    renderWithApp({ route: '/' });

    const about = await screen.findByRole('region', { name: 'A Family on Mission' }, FIRST);
    expect(about).toHaveClass('bg-white', 'dark:bg-[#0a1d2e]');
  });
  test('the page moves with what it shows, only when motion is allowed', async () => {
    server.use(
      http.get(`${API}/public/events`, () => HttpResponse.json({ data: [anEventCard()] })),
      http.get(`${API}/public/sermons/highlights`, () => HttpResponse.json({ data: [aSermonCard(), aSermonCard({ video_id: 'rootedGrnd1', title: 'Rooted and grounded' })] })),
    );
    renderWithApp({ route: '/' });

    const sermons = await screen.findByRole('region', { name: 'Latest Sermons' }, FIRST);
    // The sermon's play disc breathes; each section's eyebrow rule draws itself in.
    expect(sermons.querySelector('.motion-safe\\:animate-play-ring')).not.toBeNull();
    expect(document.querySelectorAll('[data-eyebrow-rule]').length).toBeGreaterThanOrEqual(3);
    // The next event's picture drifts closer while in view; the sermons' rows come in one by one.
    const events = screen.getByRole('region', { name: 'Coming Up', exact: true });
    expect(events.querySelector('[data-slow-zoom]')).not.toBeNull();
    expect(sermons.querySelectorAll('[data-row-in]')).toHaveLength(1);
  });
  test('the verse of the day sits between the hero and About, on their one canvas', async () => {
    renderWithApp({ route: '/' });

    const verse = await screen.findByRole('region', { name: 'Verse of the day' }, FIRST);
    expect(await within(verse).findByText('This is the day which the LORD hath made; we will rejoice and be glad in it.')).toBeInTheDocument();
    expect(verse).toHaveTextContent('Psalm 118:24 (KJV)');
    expect(verse).toHaveClass('bg-white', 'dark:bg-[#0a1d2e]');
    const hero = screen.getByRole('region', { name: 'Where God Meets With His People' });
    const about = screen.getByRole('region', { name: 'A Family on Mission' });
    expect(hero.compareDocumentPosition(verse) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(verse.compareDocumentPosition(about) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
  test('while the verse loads it keeps its room; if it can’t load, the hero runs straight into About', async () => {
    server.use(http.get(`${API}/public/verse`, () => new Promise(() => {})));
    const { unmount } = renderWithApp({ route: '/' });

    const verse = await screen.findByRole('region', { name: 'Verse of the day' }, FIRST);
    expect(verse.querySelector('[data-verse-loading]')).toHaveAttribute('aria-hidden', 'true');
    unmount();

    server.use(http.get(`${API}/public/verse`, () => HttpResponse.json({ message: 'Down' }, { status: 503 })));
    renderWithApp({ route: '/' });
    await screen.findByRole('region', { name: 'A Family on Mission' }, FIRST);
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Verse of the day' })).not.toBeInTheDocument(), FIRST);
  });
});
