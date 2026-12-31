import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { aFollowUpLeader, aMe, anUsher } from '@/test/fixtures';
import { API, server } from '@/test/server';
import { http, HttpResponse } from 'msw';
import { aSession, pathOf, renderWithApp } from '@/test/render';

afterEach(() => {
  document.documentElement.classList.remove('dark');
  vi.unstubAllGlobals();
});

describe('the header', () => {
  test('there is no page search, and Ctrl K does nothing', async () => {
    const { user } = renderWithApp({ route: '/dashboard', session: aSession(), me: aMe('admin') });
    await screen.findByRole('navigation', { name: 'Main' });

    expect(screen.queryByRole('button', { name: /Search/ })).not.toBeInTheDocument();
    await user.keyboard('{Control>}k{/Control}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

// Phase Q (owner, 2026-12-16): "fix text bolding bug in the dashboard sidebar": only the page you're on is heavier.
describe('the menu’s weights', () => {
  test('every page’s name and group name is in the normal weight; the current page alone is heavier', async () => {
    renderWithApp({ route: '/dashboard', session: aSession(), me: aMe('admin') });
    const nav = await screen.findByRole('navigation', { name: 'Main' });

    for (const link of within(nav).getAllByRole('link')) {
      const current = link.getAttribute('aria-current') === 'page';
      expect(link).toHaveClass(current ? 'font-semibold' : 'font-normal');
      expect(link).not.toHaveClass(current ? 'font-normal' : 'font-semibold');
      expect(link).not.toHaveClass('font-medium');
      // Told apart from the group names by a stronger ink, not by weight.
      if (!current) expect(link).toHaveClass('text-ink');
    }
    for (const name of ['People', 'Services', 'Settings']) {
      const label = within(nav).getByText(name, { selector: 'p' });
      expect(label).toHaveClass('font-normal', 'text-ink-muted');
    }
  });

  test('a line parts the menu from the card with your name, so a row scrolling under it looks meant', async () => {
    renderWithApp({ route: '/dashboard', session: aSession(), me: aMe('admin') });

    const card = await screen.findByRole('link', { name: /^My profile: / });
    expect(card.parentElement).toHaveClass('border-t', 'border-line-strong', 'pt-3');
  });
});

describe('quick add (+ New)', () => {
  const quickAddItems = async (user) => {
    await user.click(await screen.findByRole('button', { name: 'New' }));
    const menu = await screen.findByRole('menu', { name: 'New' });
    return within(menu)
      .getAllByRole('menuitem')
      .map((item) => item.textContent);
  };

  test.each([
    [
      'an admin',
      () => aMe('admin'),
      ['Add a first timer', 'Upload first timers', 'Add a member', 'Invite to sign in', 'Copy join link'],
    ],
    [
      'a Follow-up leader',
      aFollowUpLeader,
      ['Add a first timer', 'Upload first timers'],
    ],
    [
      'a Follow-up member',
      () => aMe('worker'),
      ['Add a first timer', 'Upload first timers'],
    ],
  ])('%s gets their quick-add items', async (_, me, items) => {
    const { user } = renderWithApp({ route: '/dashboard', session: aSession(), me: me() });
    expect(await quickAddItems(user)).toEqual(items);
  });

  test('Add a first timer opens the add page', async () => {
    const { router, user } = renderWithApp({
      route: '/dashboard',
      session: aSession(),
      me: aMe('worker'),
    });
    await quickAddItems(user);
    await user.click(screen.getByRole('menuitem', { name: 'Add a first timer' }));
    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/first-timers/new'));
    expect(router.state.location.search).toBe('');
  });

  test('someone outside Follow-up has no New button', async () => {
    renderWithApp({ route: '/dashboard', session: aSession(), me: anUsher() });
    await screen.findByRole('navigation', { name: 'Main' });
    expect(screen.queryByRole('button', { name: 'New' })).not.toBeInTheDocument();
  });

  test('a super admin adds what an admin adds (phase A)', async () => {
    const { user } = renderWithApp({ route: '/dashboard', session: aSession(), me: aMe('super_admin') });
    expect(await quickAddItems(user)).toEqual([
      'Add a first timer',
      'Upload first timers',
      'Add a member',
      'Invite to sign in',
      'Copy join link',
    ]);
  });

  test('Add a member opens the add page under Members (phase O)', async () => {
    const { router, user } = renderWithApp({ route: '/dashboard', session: aSession(), me: aMe('admin') });
    await quickAddItems(user);
    await user.click(screen.getByRole('menuitem', { name: 'Add a member' }));

    // The page loads lazily; its first render in a busy test worker can take over 3s, after a full Home (phase F).
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Add a member' }, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(pathOf(router)).toBe('/dashboard/members/new');
  });

  test('Invite to sign in opens Members with its invite dialog, and closing it clears ?new (phase O)', async () => {
    const { router, user } = renderWithApp({ route: '/dashboard', session: aSession(), me: aMe('admin') });
    await quickAddItems(user);
    await user.click(screen.getByRole('menuitem', { name: 'Invite to sign in' }));

    const dialog = await screen.findByRole('dialog', { name: 'Invite someone to sign in' }, { timeout: 5000 });
    expect(pathOf(router)).toBe('/dashboard/members');
    expect(router.state.location.search).toBe('?new=1');

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(router.state.location.search).toBe(''));
    expect(screen.queryByRole('dialog', { name: 'Invite someone to sign in' })).not.toBeInTheDocument();
  });

  test('Copy join link copies and confirms', async () => {
    const { user } = renderWithApp({ route: '/dashboard', session: aSession(), me: aMe('admin') });
    await quickAddItems(user);
    await user.click(screen.getByRole('menuitem', { name: 'Copy join link' }));

    expect(await screen.findByText('Join link copied')).toBeInTheDocument();
    await expect(navigator.clipboard.readText()).resolves.toBe('https://followup.example/join/link-token');
  });

  test('Copy join link says so when the church has no join link yet, instead of copying nothing', async () => {
    server.use(
      http.get(`${API}/church/join-link`, () =>
        HttpResponse.json({ data: { url: null, replaced_at: null } }),
      ),
    );
    const { user } = renderWithApp({ route: '/dashboard', session: aSession(), me: aMe('admin') });
    await quickAddItems(user);
    await user.click(screen.getByRole('menuitem', { name: 'Copy join link' }));

    expect(
      await screen.findByText('There’s no join link yet. An admin can create one in Join requests.'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Join link copied')).not.toBeInTheDocument();
  });

  test('Copy join link copies the loaded link straight from the click, without waiting on the network (Safari)', async () => {
    const { user, queryClient } = renderWithApp({
      route: '/dashboard',
      session: aSession(),
      me: aMe('admin'),
    });
    const joinLink = { predicate: (query) => query.queryKey.includes('join-link') };
    await quickAddItems(user);
    await waitFor(() => expect(queryClient.getQueryCache().findAll(joinLink)[0]?.state.data).toBeDefined());

    // The loaded link has gone stale, and the network is now slow.
    server.use(http.get(`${API}/church/join-link`, () => new Promise(() => {})));
    await queryClient.invalidateQueries({ ...joinLink, refetchType: 'none' });
    await user.click(screen.getByRole('menuitem', { name: 'Copy join link' }));

    expect(await screen.findByText('Join link copied')).toBeInTheDocument();
    await expect(navigator.clipboard.readText()).resolves.toBe('https://followup.example/join/link-token');
  });

  test('Copy join link explains a failure when the link can’t load', async () => {
    server.use(
      http.get(`${API}/church/join-link`, () =>
        HttpResponse.json({ message: 'Server error.', code: 'server_error' }, { status: 500 }),
      ),
    );
    const { user } = renderWithApp({ route: '/dashboard', session: aSession(), me: aMe('admin') });
    await quickAddItems(user);
    await user.click(screen.getByRole('menuitem', { name: 'Copy join link' }));

    expect(
      await screen.findByText(
        'We couldn’t copy the join link. Open Join requests to copy it there.',
        {},
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
  });

  test('Copy join link explains a failure when the clipboard is unavailable (plain http)', async () => {
    const { user } = renderWithApp({ route: '/dashboard', session: aSession(), me: aMe('admin') });
    await quickAddItems(user);
    const clipboard = Object.getOwnPropertyDescriptor(window.navigator, 'clipboard');
    Object.defineProperty(window.navigator, 'clipboard', { value: undefined, configurable: true });
    try {
      await user.click(screen.getByRole('menuitem', { name: 'Copy join link' }));
      expect(
        await screen.findByText('We couldn’t copy the join link. Open Join requests to copy it there.'),
      ).toBeInTheDocument();
    } finally {
      if (clipboard) Object.defineProperty(window.navigator, 'clipboard', clipboard);
    }
  });
});

describe('theme menu', () => {
  test('offers Light, Dark and System, with System chosen at first', async () => {
    const { user } = renderWithApp({ route: '/dashboard', session: aSession(), me: aMe('worker') });

    await user.click(await screen.findByRole('button', { name: 'Theme' }));
    const items = await screen.findAllByRole('menuitemradio');
    expect(items.map((item) => item.textContent)).toEqual(['Light', 'Dark', 'System']);
    expect(screen.getByRole('menuitemradio', { name: 'System' })).toHaveAttribute('aria-checked', 'true');
  });

  test('choosing Dark switches the page to dark and remembers it', async () => {
    const { user } = renderWithApp({ route: '/dashboard', session: aSession(), me: aMe('worker') });

    await user.click(await screen.findByRole('button', { name: 'Theme' }));
    await user.click(await screen.findByRole('menuitemradio', { name: 'Dark' }));

    expect(document.documentElement).toHaveClass('dark');
    expect(localStorage.getItem('gccc_followup.theme')).toBe('dark');
  });
});
