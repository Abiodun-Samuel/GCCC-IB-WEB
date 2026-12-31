import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aSermonCard, paginated } from '@/test/fixtures';
import { renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// The sermons for everyone (owner, 2026-12-11, item 8), in the homepage's frame.
const FIRST = { timeout: 10_000 };
const SUNDAY = { id: '01JSRMNGRPHSTS000000000001', title: 'Sunday services' };
const MIDWEEK = { id: '01JSRMNGRPHSTS000000000002', title: 'Midweek services' };

/** n cards, each its own video, newest first. */
const cards = (n, overrides = {}) =>
  Array.from({ length: n }, (_, index) =>
    aSermonCard({ video_id: `sermon${String(index + 1).padStart(5, '0')}`, title: `Sermon ${index + 1}`, ...overrides }),
  );

function library({ latest = cards(4), shelves = [], days = [] } = {}) {
  server.use(
    http.get(`${API}/public/sermons`, () => HttpResponse.json(paginated(latest, { per_page: 12 }))),
    http.get(`${API}/public/sermons/shelves`, () => HttpResponse.json(paginated(shelves, { per_page: 6 }))),
    http.get(`${API}/public/sermons/days`, () => HttpResponse.json({ data: days })),
    http.get(`${API}/public/sermons/filters`, () =>
      HttpResponse.json({ data: { groups: [{ ...SUNDAY, count: 12 }, { ...MIDWEEK, count: 2 }], years: [2026, 2025] } }),
    ),
  );
}

describe('SermonsPage', () => {
  test('with no filters, shows the latest and a shelf for each playlist, with See all', async () => {
    library({
      shelves: [
        { group: { ...SUNDAY, count: 12 }, sermons: cards(4, { group: SUNDAY }) },
        { group: { ...MIDWEEK, count: 2 }, sermons: cards(2, { group: MIDWEEK }) },
      ],
    });
    const { user, router } = renderWithApp({ route: '/sermons' });

    expect(await screen.findByRole('heading', { level: 1, name: 'Sermons' }, FIRST)).toBeInTheDocument();
    const latest = await screen.findByRole('region', { name: 'Latest' });
    expect(within(latest).getAllByRole('article')).toHaveLength(4);
    expect(within(latest).getByRole('link', { name: 'Sermon 1' })).toHaveAttribute('href', '/sermons/sermon00001');
    expect(within(latest).getAllByText('Sun 6 Dec 2026')).toHaveLength(4);

    const sunday = screen.getByRole('region', { name: 'Sunday services' });
    expect(within(sunday).getByText('12 sermons')).toBeInTheDocument();
    expect(within(sunday).getAllByRole('article')).toHaveLength(4);
    expect(within(screen.getByRole('region', { name: 'Midweek services' })).getAllByRole('article')).toHaveLength(2);

    await user.click(within(sunday).getByRole('link', { name: 'See all in Sunday services' }));
    await waitFor(() => expect(router.state.location.search).toBe(`?group=${SUNDAY.id}`));
  });

  test('filters by words, playlist, year and month, kept in the address, with a count, Load more and Clear filters', async () => {
    library({ shelves: [{ group: { ...SUNDAY, count: 12 }, sermons: cards(4, { group: SUNDAY }) }] });
    const asked = [];
    server.use(
      http.get(`${API}/public/sermons`, ({ request }) => {
        const query = new URL(request.url).searchParams;
        asked.push(query.toString());
        if (!query.has('year')) return HttpResponse.json(paginated(cards(4), { per_page: 12 }));
        return query.get('page') === '2'
          ? HttpResponse.json(paginated(cards(2, { title: 'Later' }).map((card, index) => ({ ...card, video_id: `latersermo${index}` })), { current_page: 2, last_page: 2, total: 14, per_page: 12 }))
          : HttpResponse.json(paginated(cards(12), { current_page: 1, last_page: 2, total: 14, per_page: 12 }));
      }),
    );
    const { user, router } = renderWithApp({ route: '/sermons?year=2026' });

    expect(await screen.findByRole('heading', { level: 2, name: '14 sermons' }, FIRST)).toBeInTheDocument();
    const results = screen.getByRole('list', { name: 'Sermons found' });
    expect(within(results).getAllByRole('article')).toHaveLength(12);
    await user.click(screen.getByRole('button', { name: 'Load more' }));
    await waitFor(() => expect(within(results).getAllByRole('article')).toHaveLength(14));
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();

    await user.type(screen.getByLabelText('Search sermons'), 'grace{Enter}');
    await waitFor(() => expect(router.state.location.search).toBe('?year=2026&search=grace'));
    await waitFor(() => expect(asked.at(-1)).toMatch(/search=grace/));
    expect(asked.at(-1)).toMatch(/year=2026/);

    await user.click(screen.getByRole('button', { name: /Month$/ }));
    await user.click(await screen.findByRole('option', { name: 'March' }));
    await waitFor(() => expect(router.state.location.search).toBe('?year=2026&search=grace&month=3'));

    await user.click(screen.getByRole('button', { name: /Playlist$/ }));
    await user.click(await screen.findByRole('option', { name: 'Sunday services (12)' }));
    await waitFor(() => expect(router.state.location.search).toContain(`group=${SUNDAY.id}`));

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => expect(router.state.location.search).toBe(''));
    expect(await screen.findByRole('region', { name: 'Latest' })).toBeInTheDocument();
    expect(screen.getByLabelText('Search sermons')).toHaveValue('');
  });

  test('a month waits for a year', async () => {
    library();
    renderWithApp({ route: '/sermons' });

    await screen.findByRole('region', { name: 'Latest' }, FIRST);
    expect(screen.getByRole('button', { name: /Month$/ })).toBeDisabled();
  });

  test('says when there are no sermons, and when none match', async () => {
    const { unmount } = renderWithApp({ route: '/sermons' });
    expect(await screen.findByRole('heading', { name: 'No sermons yet' }, FIRST)).toBeInTheDocument();
    unmount();

    library({ latest: [] });
    const { user, router } = renderWithApp({ route: '/sermons?search=zzz' });
    expect(await screen.findByRole('heading', { name: 'No sermons match' }, FIRST)).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: 'Clear filters' }).at(-1));
    await waitFor(() => expect(router.state.location.search).toBe(''));
  });

  test('while it loads, the latest row and two shelves stand in', async () => {
    server.use(
      http.get(`${API}/public/sermons`, () => new Promise(() => {})),
      http.get(`${API}/public/sermons/shelves`, () => new Promise(() => {})),
    );
    renderWithApp({ route: '/sermons' });

    await screen.findByRole('heading', { level: 1, name: 'Sermons' }, FIRST);
    expect(document.querySelectorAll('[data-shelf-skeleton]')).toHaveLength(3);
    expect(document.querySelectorAll('[data-sermon-card-skeleton]')).toHaveLength(12);
  });
});

describe('SermonsPage, after the review', () => {
  test('a link with a playlist that isn’t one shows the library, not an error', async () => {
    library();
    renderWithApp({ route: '/sermons?group=nonsense' });

    expect(await screen.findByRole('region', { name: 'Latest' }, FIRST)).toBeInTheDocument();
    expect(screen.queryByText(/couldn’t load/i)).not.toBeInTheDocument();
  });

  test('while a filter loads, a page of cards stands in, with its count’s line', async () => {
    library();
    server.use(http.get(`${API}/public/sermons`, () => new Promise(() => {})));
    renderWithApp({ route: '/sermons?year=2026' });

    await waitFor(() => expect(document.querySelectorAll('[data-sermon-card-skeleton]')).toHaveLength(12), FIRST);
    expect(document.querySelector('[data-results-heading-skeleton]')).not.toBeNull();
  });

  test('a shelf’s stand-in has its name, its count and See all', async () => {
    server.use(
      http.get(`${API}/public/sermons`, () => new Promise(() => {})),
      http.get(`${API}/public/sermons/shelves`, () => new Promise(() => {})),
    );
    renderWithApp({ route: '/sermons' });

    await waitFor(() => expect(document.querySelectorAll('[data-shelf-heading-skeleton]')).toHaveLength(3), FIRST);
    expect(document.querySelector('[data-shelf-heading-skeleton]').children).toHaveLength(3);
  });
});

describe('SermonsPage, by day (phase S)', () => {
  const THE_MESSAGES = { id: '01JSRMNGRPHSTS000000000003', title: 'Sunday messages' };
  const dayShelf = (day, label, count, overrides = {}) => ({ day, label, count, sermons: cards(Math.min(count, 4), { day, ...overrides }) });

  test('shows a shelf for each day after Latest, before the playlists, each with See all', async () => {
    library({
      days: [dayShelf('sunday', 'Sunday services', 30), dayShelf('tuesday', 'Tuesday services', 3), dayShelf('other', 'Other days', 2)],
      shelves: [{ group: { ...THE_MESSAGES, count: 12 }, sermons: cards(4, { group: THE_MESSAGES }) }],
    });
    const { user, router } = renderWithApp({ route: '/sermons' });

    await screen.findByRole('region', { name: 'Latest' }, FIRST);
    expect(within(screen.getByRole('main')).getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
      'Latest',
      'Sunday services',
      'Tuesday services',
      'Other days',
      'Sunday messages',
    ]);
    const tuesday = screen.getByRole('region', { name: 'Tuesday services' });
    expect(within(tuesday).getByText('3 sermons')).toBeInTheDocument();
    expect(within(tuesday).getAllByRole('article')).toHaveLength(3);
    expect(within(screen.getByRole('region', { name: 'Sunday services' })).getAllByRole('article')).toHaveLength(4);

    await user.click(within(tuesday).getByRole('link', { name: 'See all Tuesday services' }));
    await waitFor(() => expect(router.state.location.search).toBe('?day=tuesday'));
  });

  test('the Day filter lists that day’s sermons', async () => {
    library();
    const asked = [];
    server.use(
      http.get(`${API}/public/sermons`, ({ request }) => {
        const query = new URL(request.url).searchParams;
        asked.push(query.toString());
        return HttpResponse.json(paginated(query.get('day') === 'tuesday' ? cards(2, { day: 'tuesday', title: 'Prayer' }) : cards(4), { per_page: 12 }));
      }),
    );
    const { user, router } = renderWithApp({ route: '/sermons' });

    await screen.findByRole('region', { name: 'Latest' }, FIRST);
    await user.click(screen.getByRole('button', { name: /Day$/ }));
    expect((await screen.findAllByRole('option')).map((option) => option.textContent)).toEqual(['All days', 'Sunday services', 'Tuesday services', 'Other days']);
    await user.click(screen.getByRole('option', { name: 'Tuesday services' }));

    await waitFor(() => expect(router.state.location.search).toBe('?day=tuesday'));
    expect(await screen.findByRole('heading', { level: 2, name: '2 sermons' })).toBeInTheDocument();
    expect(asked.at(-1)).toMatch(/(^|&)day=tuesday(&|$)/);
  });

  test('says so when the days can’t load, with Try again', async () => {
    library();
    server.use(http.get(`${API}/public/sermons/days`, () => HttpResponse.json({ message: 'Server Error' }, { status: 500 })));
    renderWithApp({ route: '/sermons' });

    expect(await screen.findByRole('button', { name: 'Try again' }, FIRST)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Latest' })).not.toBeInTheDocument();
  });

  test('while the days load, the same three shelves stand in', async () => {
    library();
    let answered = 0;
    server.use(
      http.get(`${API}/public/sermons/days`, () => new Promise(() => {})),
      http.get(`${API}/public/sermons`, () => {
        answered += 1;
        return HttpResponse.json(paginated(cards(4), { per_page: 12 }));
      }),
      http.get(`${API}/public/sermons/shelves`, () => {
        answered += 1;
        return HttpResponse.json(paginated([], { per_page: 6 }));
      }),
    );
    renderWithApp({ route: '/sermons' });

    // The latest and the playlists have come; the days haven't, so the library still waits.
    await waitFor(() => expect(answered).toBe(2), FIRST);
    await expect(screen.findByRole('region', { name: 'Latest' }, { timeout: 500 })).rejects.toThrow();
    expect(document.querySelectorAll('[data-shelf-skeleton]')).toHaveLength(3);
  });
});
