import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, aSermonCard, paginated } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Managing the sermons (owner, 2026-12-11: "admins can fetch now, hide, feature or regroup any video").
const FIRST = { timeout: 10_000 };
const ADMIN = { session: aSession(), me: aMe('admin') };
const SUNDAY = { id: '01JSRMNGRPHSTS000000000001', title: 'Sunday services' };
const MIDWEEK = { id: '01JSRMNGRPHSTS000000000002', title: 'Midweek services' };

const managed = (overrides = {}) => ({
  ...aSermonCard(),
  id: '01JSERMON00000000000000001',
  hidden: false,
  featured: false,
  group_locked: false,
  visible: true,
  day_locked: false,
  ...overrides,
});
const GRACE = managed();
const ROOTED = managed({ id: '01JSERMON00000000000000002', video_id: 'rootedGrnd1', title: 'Rooted and grounded', group: MIDWEEK, group_locked: true });

const aFetch = (overrides = {}) => ({
  id: '01JFETCH000000000000000001',
  status: 'done',
  trigger: 'schedule',
  added: 3,
  updated: 40,
  removed: 1,
  error: null,
  started_at: '2026-12-11T04:00:00+00:00',
  finished_at: '2026-12-11T04:00:20+00:00',
  created_at: '2026-12-11T04:00:00+00:00',
  ...overrides,
});

/** The admin's page with these sermons and playlists; each change's body is kept, and each list's query in `sent.lists`. */
function admin({ fetch = aFetch(), configured = true, sermons = [GRACE, ROOTED] } = {}) {
  const sent = [];
  sent.lists = [];
  const keep = (name) => async ({ request, params }) => {
    sent.push({ name, params: { ...params }, body: await request.json() });
    return HttpResponse.json({ data: name === 'bulk' ? { updated: 2 } : { ...GRACE } });
  };
  server.use(
    http.get(`${API}/sermons/fetches/latest`, () => HttpResponse.json({ data: { configured, fetch } })),
    http.get(`${API}/sermons`, ({ request }) => {
      sent.lists.push(new URL(request.url).searchParams.toString());
      return HttpResponse.json(paginated(sermons, { per_page: 25 }));
    }),
    http.get(`${API}/sermon-groups`, () =>
      HttpResponse.json(
        paginated(
          [
            { ...SUNDAY, youtube_playlist_id: 'PLsunday', hidden: false, sermons_count: 40, visible_count: 38 },
            { ...MIDWEEK, youtube_playlist_id: 'PLmidweek', hidden: false, sermons_count: 12, visible_count: 12 },
            { id: '01JSRMNGRPHSTS000000000003', title: 'Choir', youtube_playlist_id: 'PLchoir', hidden: false, sermons_count: 5, visible_count: 5 },
          ],
          { per_page: 50 },
        ),
      ),
    ),
    http.get(`${API}/sermon-groups/choices`, () => HttpResponse.json({ data: [SUNDAY, MIDWEEK].map((group) => ({ ...group, hidden: false })) })),
    http.patch(`${API}/sermons/:sermon`, keep('update')),
    http.post(`${API}/sermons/bulk`, keep('bulk')),
    http.patch(`${API}/sermon-groups/:sermonGroup`, keep('group')),
  );
  return sent;
}

describe('SermonsAdminPage', () => {
  test('shows the last fetch and fetches now, following it until it’s done', async () => {
    admin();
    let polls = 0;
    server.use(
      http.post(`${API}/sermons/fetches`, () => HttpResponse.json({ data: aFetch({ id: '01JFETCH000000000000000002', status: 'queued', trigger: 'admin', added: 0, removed: 0, created_at: new Date().toISOString() }) }, { status: 202 })),
    );
    const { user } = renderWithApp({ route: '/dashboard/sermons', ...ADMIN });

    expect(await screen.findByText(/3 new, 1 removed/, {}, FIRST)).toBeInTheDocument();
    server.use(
      http.get(`${API}/sermons/fetches/latest`, () => {
        polls += 1;
        return HttpResponse.json({
          data: { configured: true, fetch: polls < 2 ? aFetch({ status: 'running', added: 0, removed: 0, created_at: new Date().toISOString() }) : aFetch({ id: '01JFETCH000000000000000002', added: 5, removed: 0 }) },
        });
      }),
    );
    await user.click(screen.getByRole('button', { name: 'Fetch now' }));

    expect(await screen.findByText('Fetching the sermons from YouTube…')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fetch now' })).toBeDisabled();
    expect(await screen.findByText(/5 new, 0 removed/, {}, { timeout: 9_000 })).toBeInTheDocument();
  }, 15_000);

  test('says when it isn’t set up, and why a fetch failed', async () => {
    admin({ configured: false, fetch: null });
    const { unmount } = renderWithApp({ route: '/dashboard/sermons', ...ADMIN });

    expect(await screen.findByText(/YOUTUBE_API_KEY and YOUTUBE_CHANNEL_ID/, {}, FIRST)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fetch now' })).toBeDisabled();
    unmount();

    admin({ fetch: aFetch({ status: 'failed', error: 'quota' }) });
    renderWithApp({ route: '/dashboard/sermons', ...ADMIN });
    expect(await screen.findByText('YouTube’s daily limit is used up; press Fetch now tomorrow, or it tries again on Monday. Nothing on the website changed.', {}, FIRST)).toBeInTheDocument();
  });

  test('lists every sermon with its playlist and whether visitors see it', async () => {
    admin({ sermons: [GRACE, ROOTED, managed({ id: '01JSERMON00000000000000003', video_id: 'anthem00001', title: 'Anthem', hidden: false, visible: false, featured: true })] });
    renderWithApp({ route: '/dashboard/sermons', ...ADMIN });

    const table = await screen.findByRole('table', { name: 'Sermons' }, FIRST);
    const [grace, rooted, anthem] = within(table).getAllByRole('row').slice(1);
    expect(within(grace).getByRole('link', { name: 'Grace upon grace' })).toHaveAttribute('href', '/sermons/graceUpon01');
    expect(within(grace).getByText('Showing')).toBeInTheDocument();
    expect(within(rooted).getByText('Midweek services (moved)')).toBeInTheDocument();
    expect(within(anthem).getByText('Playlist hidden')).toBeInTheDocument();
    expect(within(anthem).getByText('On the homepage')).toBeInTheDocument();
  });

  test('hides, features and moves a sermon from its row', async () => {
    const sent = admin();
    const { user } = renderWithApp({ route: '/dashboard/sermons', ...ADMIN });

    const table = await screen.findByRole('table', { name: 'Sermons' }, FIRST);
    const row = within(table).getAllByRole('row')[1];
    const act = async (item) => {
      await user.click(within(row).getByRole('button', { name: 'Actions for Grace upon grace' }));
      await user.click(await screen.findByRole('menuitem', { name: item }));
    };

    await act('Hide');
    await waitFor(() => expect(sent.at(-1)).toEqual({ name: 'update', params: { sermon: GRACE.id }, body: { hidden: true } }));
    await act('Put on the homepage');
    await waitFor(() => expect(sent.at(-1).body).toEqual({ featured: true }));

    await act('Move to a playlist');
    const dialog = await screen.findByRole('dialog', { name: 'Move Grace upon grace' });
    await user.click(within(dialog).getByRole('radio', { name: 'Midweek services' }));
    await user.click(within(dialog).getByRole('button', { name: 'Move' }));
    await waitFor(() => expect(sent.at(-1).body).toEqual({ group: MIDWEEK.id }));
  });

  test('hides and moves several at once', async () => {
    const sent = admin();
    const { user } = renderWithApp({ route: '/dashboard/sermons', ...ADMIN });

    await screen.findByRole('table', { name: 'Sermons' }, FIRST);
    await user.click(screen.getByRole('checkbox', { name: 'Select Grace upon grace' }));
    await user.click(screen.getByRole('checkbox', { name: 'Select Rooted and grounded' }));
    const bar = screen.getByRole('region', { name: 'Selected sermons' });
    expect(within(bar).getByText('2 sermons selected')).toBeInTheDocument();

    await user.click(within(bar).getByRole('button', { name: 'Hide' }));
    await waitFor(() => expect(sent.at(-1)).toEqual({ name: 'bulk', params: {}, body: { ids: [GRACE.id, ROOTED.id], hidden: true } }));

    await user.click(screen.getByRole('checkbox', { name: 'Select Grace upon grace' }));
    await user.click(screen.getByRole('checkbox', { name: 'Select Rooted and grounded' }));
    await user.click(within(screen.getByRole('region', { name: 'Selected sermons' })).getByRole('button', { name: 'Move' }));
    const dialog = await screen.findByRole('dialog', { name: 'Move 2 sermons' });
    await user.click(within(dialog).getByRole('radio', { name: /Follow YouTube/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Move' }));
    await waitFor(() => expect(sent.at(-1).body).toEqual({ ids: [GRACE.id, ROOTED.id], group: 'auto' }));
  });

  test('hides a playlist', async () => {
    const sent = admin();
    const { user } = renderWithApp({ route: '/dashboard/sermons?tab=playlists', ...ADMIN });

    const table = await screen.findByRole('table', { name: 'Playlists' }, FIRST);
    const choir = within(table).getAllByRole('row')[3];
    expect(within(choir).getByText('Choir')).toBeInTheDocument();
    await user.click(within(choir).getByRole('button', { name: 'Hide Choir' }));
    await waitFor(() => expect(sent.at(-1)).toEqual({ name: 'group', params: { sermonGroup: '01JSRMNGRPHSTS000000000003' }, body: { hidden: true } }));
  });

  test('how the last fetch went is a strip: green when it went, red and announced when it stopped (design A)', async () => {
    admin();
    const { unmount } = renderWithApp({ route: '/dashboard/sermons', ...ADMIN });

    const went = (await screen.findByText(/3 new, 1 removed/, {}, FIRST)).closest('[role="status"]');
    expect(went).toHaveClass('border-l-4', 'border-l-success-solid');
    unmount();

    admin({ fetch: aFetch({ status: 'failed', error: 'quota' }) });
    renderWithApp({ route: '/dashboard/sermons', ...ADMIN });
    const stopped = (await screen.findByText('The last fetch stopped', {}, FIRST)).closest('[role="alert"]');
    expect(stopped).toHaveClass('border-l-danger-solid');
    expect(stopped).toHaveTextContent('YouTube’s daily limit is used up; press Fetch now tomorrow, or it tries again on Monday. Nothing on the website changed.');
  });

  test('while it loads, the fetch panel and the table’s own columns stand in', async () => {
    server.use(
      http.get(`${API}/sermons/fetches/latest`, () => new Promise(() => {})),
      http.get(`${API}/sermons`, () => new Promise(() => {})),
    );
    renderWithApp({ route: '/dashboard/sermons', ...ADMIN });

    await waitFor(() => expect(document.querySelector('[data-fetch-panel-skeleton]')).not.toBeNull(), FIRST);
    // The strip's shape: its edge and icon around a bar for its line.
    expect(document.querySelector('[data-fetch-panel-skeleton] .border-l-4')).not.toBeNull();
    const loading = await screen.findByTestId('table-skeleton');
    expect(within(loading).getAllByRole('columnheader', { hidden: true }).map((cell) => cell.textContent)).toEqual(['Select', 'Sermon', 'Playlist', 'Day', 'Status', 'Actions']);
  });
});

describe('SermonsAdminPage, after the review', () => {
  test('a fetch unfinished after 15 minutes says it may have stopped partway, and Fetch now works again', async () => {
    admin({ fetch: aFetch({ status: 'queued', created_at: new Date(Date.now() - 20 * 60_000).toISOString(), finished_at: null }) });
    renderWithApp({ route: '/dashboard/sermons', ...ADMIN });

    expect(await screen.findByText('It didn’t finish within 15 minutes, so it may have stopped partway. Fetch now starts another.', {}, FIRST)).toBeInTheDocument();
    expect(screen.queryByText(/queue/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fetch now' })).toBeEnabled();
  });

  test('a fetch that finishes at once refreshes the list', async () => {
    admin();
    let listed = 0;
    server.use(
      http.get(`${API}/sermons`, () => {
        listed += 1;
        return HttpResponse.json(paginated([GRACE], { per_page: 25 }));
      }),
      http.post(`${API}/sermons/fetches`, () => HttpResponse.json({ data: aFetch({ id: '01JFETCH000000000000000002', added: 2 }) }, { status: 202 })),
    );
    const { user } = renderWithApp({ route: '/dashboard/sermons', ...ADMIN });

    await screen.findByRole('table', { name: 'Sermons' }, FIRST);
    const before = listed;
    await user.click(screen.getByRole('button', { name: 'Fetch now' }));
    await waitFor(() => expect(listed).toBeGreaterThan(before));
  });

  test('the last fetch’s time is a fixed time in the church’s zone, not a ticking one in a live region', async () => {
    admin();
    renderWithApp({ route: '/dashboard/sermons', ...ADMIN });

    const panel = await screen.findByText(/3 new, 1 removed/, {}, FIRST);
    expect(panel.textContent).toContain('11 Dec 2026, 5:00 am');
    expect(panel.closest('[aria-live]')?.getAttribute('aria-live') ?? 'polite').toBe('polite');
    expect(document.querySelectorAll('[aria-live]').length).toBeLessThanOrEqual(document.querySelectorAll('[role="status"], [role="alert"]').length + 1);
  });

  test('moves to any of the playlists, beyond the first 50, hidden ones marked', async () => {
    const sent = admin();
    server.use(
      http.get(`${API}/sermon-groups/choices`, () =>
        HttpResponse.json({ data: [SUNDAY, { id: '01JSRMNGRPHSTS000000000099', title: 'Zion songs', hidden: true }].map((group) => ({ hidden: false, ...group })) }),
      ),
    );
    const { user } = renderWithApp({ route: '/dashboard/sermons', ...ADMIN });

    const table = await screen.findByRole('table', { name: 'Sermons' }, FIRST);
    await user.click(within(within(table).getAllByRole('row')[1]).getByRole('button', { name: 'Actions for Grace upon grace' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Move to a playlist' }));
    const dialog = await screen.findByRole('dialog', { name: 'Move Grace upon grace' });
    await user.click(within(dialog).getByRole('radio', { name: 'Zion songs (hidden)' }));
    await user.click(within(dialog).getByRole('button', { name: 'Move' }));
    await waitFor(() => expect(sent.at(-1).body).toEqual({ group: '01JSRMNGRPHSTS000000000099' }));
  });

  test('while the list loads, the selection bar stands in above the table', async () => {
    admin();
    server.use(http.get(`${API}/sermons`, () => new Promise(() => {})));
    renderWithApp({ route: '/dashboard/sermons', ...ADMIN });

    await waitFor(() => expect(document.querySelector('[data-selection-bar-skeleton]')).not.toBeNull(), FIRST);
  });
});

describe('SermonsAdminPage, by day (phase S)', () => {
  const TUESDAY_ONE = managed({ id: '01JSERMON00000000000000004', video_id: 'prayerChng1', title: 'Prayer changes things', day: 'tuesday' });
  const MOVED_DAY = managed({ id: '01JSERMON00000000000000005', video_id: 'movedSundy1', title: 'Moved to Tuesday', day: 'tuesday', day_locked: true });

  test('shows each sermon’s day and filters by it', async () => {
    const sent = admin({ sermons: [{ ...GRACE, group: MIDWEEK }, TUESDAY_ONE, MOVED_DAY] });
    const { user, router } = renderWithApp({ route: '/dashboard/sermons', ...ADMIN });

    const table = await screen.findByRole('table', { name: 'Sermons' }, FIRST);
    const [grace, tuesday, moved] = within(table).getAllByRole('row').slice(1);
    expect(within(grace).getByText('Sunday services')).toBeInTheDocument();
    expect(within(tuesday).getByText('Tuesday services')).toBeInTheDocument();
    expect(within(moved).getByText('Tuesday services (changed)')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Day$/ }));
    expect((await screen.findAllByRole('option')).map((option) => option.textContent)).toEqual(['All days', 'Sunday services', 'Tuesday services', 'Other days']);
    await user.click(screen.getByRole('option', { name: 'Other days' }));
    await waitFor(() => expect(router.state.location.search).toBe('?day=other'));
    await waitFor(() => expect(sent.lists.at(-1)).toBe('day=other&page=1'));
  });

  test('changes one sermon’s day, and puts it back to its date', async () => {
    const sent = admin();
    const { user } = renderWithApp({ route: '/dashboard/sermons', ...ADMIN });

    const table = await screen.findByRole('table', { name: 'Sermons' }, FIRST);
    const row = within(table).getAllByRole('row')[1];
    const changeDay = async (choice) => {
      await user.click(within(row).getByRole('button', { name: 'Actions for Grace upon grace' }));
      await user.click(await screen.findByRole('menuitem', { name: 'Change day' }));
      const dialog = await screen.findByRole('dialog', { name: 'Change the day of Grace upon grace' });
      expect(within(dialog).getAllByRole('radio').map((radio) => radio.closest('label').textContent)).toEqual([
        'From its date',
        'Sunday services',
        'Tuesday services',
        'Other days',
      ]);
      expect(within(dialog).getByRole('button', { name: 'Save' })).toBeDisabled();
      await user.click(within(dialog).getByRole('radio', { name: choice }));
      await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    };

    await changeDay('Tuesday services');
    await waitFor(() => expect(sent.at(-1)).toEqual({ name: 'update', params: { sermon: GRACE.id }, body: { day: 'tuesday' } }));
    expect(await screen.findByText('Day changed.')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await changeDay('From its date');
    await waitFor(() => expect(sent.at(-1).body).toEqual({ day: 'auto' }));
  });

  test('changes the day of the sermons ticked', async () => {
    const sent = admin();
    const { user } = renderWithApp({ route: '/dashboard/sermons', ...ADMIN });

    await screen.findByRole('table', { name: 'Sermons' }, FIRST);
    await user.click(screen.getByRole('checkbox', { name: 'Select Grace upon grace' }));
    await user.click(screen.getByRole('checkbox', { name: 'Select Rooted and grounded' }));
    await user.click(within(screen.getByRole('region', { name: 'Selected sermons' })).getByRole('button', { name: 'Change day' }));
    const dialog = await screen.findByRole('dialog', { name: 'Change the day of 2 sermons' });
    await user.click(within(dialog).getByRole('radio', { name: 'Other days' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(sent.at(-1)).toEqual({ name: 'bulk', params: {}, body: { ids: [GRACE.id, ROOTED.id], day: 'other' } }));
    expect(await screen.findByText('2 sermons changed.')).toBeInTheDocument();
    expect(screen.queryByText('2 sermons selected')).not.toBeInTheDocument();
  });
});
