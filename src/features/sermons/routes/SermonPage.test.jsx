import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aSermon, aSermonCard } from '@/test/fixtures';
import { renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// A sermon's page (phase K), in the homepage's frame: it plays here only once asked.
// (The frame's footer has a frame of its own, the map: the player is found by its address.)
const FIRST = { timeout: 10_000 };
const showing = (sermon) =>
  server.use(http.get(`${API}/public/sermons/${sermon.video_id}`, () => HttpResponse.json({ data: sermon })));

describe('SermonPage', () => {
  test('plays in YouTube’s privacy-enhanced player only once Play is pressed', async () => {
    showing(aSermon({ more: [aSermonCard({ video_id: 'nextSermon1', title: 'Rooted and grounded' })] }));
    const { user } = renderWithApp({ route: '/sermons/graceUpon01' });

    expect(await screen.findByRole('heading', { level: 1, name: 'Grace upon grace' }, FIRST)).toBeInTheDocument();
    expect(screen.getAllByText('Sun 6 Dec 2026')).toHaveLength(2);
    // On the player's picture and among the facts.
    expect(screen.getAllByText('1:02:03').length).toBeGreaterThanOrEqual(2);
    // Its day group and its playlist, both called Sunday services here, each to its own list (phase S).
    expect(screen.getAllByRole('link', { name: 'Sunday services' }).map((link) => link.getAttribute('href'))).toEqual([
      '/sermons?day=sunday',
      '/sermons?group=01JSRMNGRPHSTS000000000001',
    ]);
    expect(screen.getByText('A word from Sunday.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Watch on YouTube (opens in a new tab)' })).toHaveAttribute('href', 'https://www.youtube.com/watch?v=graceUpon01');
    expect(document.querySelector('iframe[src*="youtube"]')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Play Grace upon grace' }));

    const player = document.querySelector('iframe[src*="youtube"]');
    expect(player).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/graceUpon01?autoplay=1&rel=0');
    expect(player).toHaveAttribute('title', 'Grace upon grace');
    expect(player).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    expect(player).toHaveAttribute('allowfullscreen');
    await waitFor(() => expect(document.activeElement).toBe(player));

    const more = screen.getByRole('region', { name: 'More from Sunday services' });
    expect(within(more).getByRole('link', { name: 'Rooted and grounded' })).toHaveAttribute('href', '/sermons/nextSermon1');
  });

  test('a video YouTube won’t let us play here links to YouTube instead', async () => {
    showing(aSermon({ embeddable: false }));
    renderWithApp({ route: '/sermons/graceUpon01' });

    await screen.findByRole('heading', { level: 1, name: 'Grace upon grace' }, FIRST);
    expect(screen.queryByRole('button', { name: /^Play/ })).not.toBeInTheDocument();
    expect(screen.getByText('This sermon plays on YouTube.')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Watch on YouTube (opens in a new tab)' })[0]).toHaveAttribute(
      'href',
      'https://www.youtube.com/watch?v=graceUpon01',
    );
  });

  test('a long title, no description and no playlist still read well', async () => {
    const title = 'The unshakeable kingdom: living faithfully, generously and joyfully in a season of change and waiting';
    showing(aSermon({ title, description: null, group: null, duration_seconds: null }));
    renderWithApp({ route: '/sermons/graceUpon01' });

    const heading = await screen.findByRole('heading', { level: 1, name: title }, FIRST);
    expect(heading).toHaveClass('wrap-break-word');
    expect(screen.queryByRole('button', { name: 'Show more' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'More sermons' })).toBeInTheDocument();
  });

  test('a long description folds after a few lines', async () => {
    showing(aSermon({ description: Array.from({ length: 9 }, (_, index) => `Paragraph ${index + 1} of the message.`).join('\n\n') }));
    const { user } = renderWithApp({ route: '/sermons/graceUpon01' });

    const more = await screen.findByRole('button', { name: 'Show more' }, FIRST);
    expect(more).toHaveAttribute('aria-expanded', 'false');
    await user.click(more);
    expect(screen.getByRole('button', { name: 'Show less' })).toHaveAttribute('aria-expanded', 'true');
  });

  test('an unknown sermon says so', async () => {
    server.use(http.get(`${API}/public/sermons/nothingHere`, () => HttpResponse.json({ message: 'Not found.' }, { status: 404 })));
    renderWithApp({ route: '/sermons/nothingHere' });

    expect(await screen.findByRole('heading', { name: 'This sermon isn’t here' }, FIRST)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See all sermons' })).toHaveAttribute('href', '/sermons');
  });

  test('its title and facts are in the hero, over the player, with the way back to the sermons', async () => {
    showing(aSermon());
    renderWithApp({ route: '/sermons/graceUpon01' });

    const heading = await screen.findByRole('heading', { level: 1, name: 'Grace upon grace' }, FIRST);
    const hero = within(heading.closest('header'));
    expect(hero.getByRole('link', { name: 'Back to Sermons' })).toHaveAttribute('href', '/sermons');
    expect(hero.getByText('Length')).toBeInTheDocument();
    const play = screen.getByRole('button', { name: 'Play Grace upon grace' });
    expect(heading.compareDocumentPosition(play) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('while it loads, the player, title and facts stand in', async () => {
    server.use(http.get(`${API}/public/sermons/graceUpon01`, () => new Promise(() => {})));
    renderWithApp({ route: '/sermons/graceUpon01' });

    await waitFor(() => expect(document.querySelector('[data-player-skeleton]')).not.toBeNull(), FIRST);
    expect(document.querySelector('[data-hero-title-skeleton]')).not.toBeNull();
    expect(document.querySelector('[data-sermon-facts-skeleton]')).not.toBeNull();
    expect(screen.getByRole('link', { name: 'Back to Sermons' })).toBeInTheDocument();
    expect(document.querySelectorAll('[data-sermon-row-skeleton]')).toHaveLength(4);
  });
});

describe('SermonPage, after the review', () => {
  test('another sermon, even one already loaded, waits for its own Play', async () => {
    const first = aSermon({ more: [aSermonCard({ video_id: 'rootedGrnd1', title: 'Rooted and grounded' })] });
    const second = aSermon({ video_id: 'rootedGrnd1', title: 'Rooted and grounded', watch_url: 'https://www.youtube.com/watch?v=rootedGrnd1', more: [aSermonCard()] });
    showing(first);
    showing(second);
    const { user } = renderWithApp({ route: '/sermons/graceUpon01' });

    await screen.findByRole('heading', { level: 1, name: 'Grace upon grace' }, FIRST);
    await user.click(screen.getByRole('link', { name: 'Rooted and grounded' }));
    await user.click(await screen.findByRole('button', { name: 'Play Rooted and grounded' }));
    expect(document.querySelector('iframe[src*="youtube"]')).not.toBeNull();

    // Back to the first, already loaded: its own picture and Play, nothing playing.
    await user.click(screen.getByRole('link', { name: 'Grace upon grace' }));
    expect(await screen.findByRole('button', { name: 'Play Grace upon grace' })).toBeInTheDocument();
    expect(document.querySelector('iframe[src*="youtube"]')).toBeNull();
  });

  test('while it loads, the Watch on YouTube button stands in too', async () => {
    server.use(http.get(`${API}/public/sermons/graceUpon01`, () => new Promise(() => {})));
    renderWithApp({ route: '/sermons/graceUpon01' });

    await waitFor(() => expect(document.querySelector('[data-watch-skeleton]')).not.toBeNull(), FIRST);
  });
});

describe('SermonPage, by day (phase S)', () => {
  test('links to its day’s sermons', async () => {
    showing(aSermon({ day: 'tuesday', preached_at: '2026-12-08T16:15:00+00:00' }));
    renderWithApp({ route: '/sermons/graceUpon01' });

    await screen.findByRole('heading', { level: 1, name: 'Grace upon grace' }, FIRST);
    expect(screen.getByRole('link', { name: 'Tuesday services' })).toHaveAttribute('href', '/sermons?day=tuesday');
    // Its date is when it went out: Tuesday evening in Lagos.
    expect(screen.getAllByText('Tue 8 Dec 2026').length).toBeGreaterThanOrEqual(1);
  });
});
