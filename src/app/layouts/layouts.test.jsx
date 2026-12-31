import { act, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { readSession } from '@/lib/api/token';
import { getSidebarOpen } from '@/lib/theme/preferences';
import { aChurchProfile, aFollowUpLeader, aMe } from '@/test/fixtures';
import { mockColourScheme, mockViewport } from '@/test/matchMedia';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const linkLabels = (container) =>
  within(container)
    .getAllByRole('link')
    .map((link) => link.textContent);

afterEach(() => vi.unstubAllGlobals());

describe('staff layout', () => {
  test('the page sits in one centred column, as wide as 80rem (owner, 2026-12-03)', async () => {
    renderWithApp({ route: '/dashboard', session: aSession(), me: aFollowUpLeader() });

    const page = (await screen.findByRole('main')).firstElementChild;
    expect(page).toHaveClass('max-w-7xl', 'mx-auto', 'w-full', 'px-4');
    // The footer's words line up with the page above them.
    expect(screen.getByRole('contentinfo').firstElementChild).toHaveClass('max-w-7xl', 'mx-auto');
  });

  test('shows the logo, church name, main nav, a skip link and the home page', async () => {
    renderWithApp({ route: '/dashboard', session: aSession(), me: aFollowUpLeader() });

    const banner = await screen.findByRole('banner');
    // The church's name beside its logo, and nothing else (the app is the church's, phase N). What's left of
    // the row decides how it shows: in full, as its short form, or not at all; it's always read out in full.
    const brand = within(banner).getByRole('link', { name: /GCCC Ojodu$/ });
    expect(brand).toHaveClass('flex-1', 'min-w-0');
    const [full, short] = brand.querySelectorAll('[aria-hidden="true"] > *');
    expect(full).toHaveTextContent('GCCC Ojodu');
    expect(short).toHaveTextContent('GCCC Oj');
    for (const words of [full, short]) {
      expect(words).toHaveClass('truncate');
      expect(words).toHaveAttribute('title', 'GCCC Ojodu');
    }
    expect(within(banner).queryByText('Follow Up')).not.toBeInTheDocument();
    // With no logo uploaded, the GCCC mark, named for the church (phase A).
    expect(within(banner).getByRole('img', { name: 'GCCC Ojodu logo' })).toHaveAttribute('src', '/images/logo/gccc.png');

    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).getByRole('link', { name: 'Members' })).toHaveAttribute('href', '/dashboard/members');
    expect(within(nav).getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).queryByRole('link', { name: 'More' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('navigation', { name: 'Main' })).toHaveLength(1);

    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute('href', '#main');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
  });

  test('shows the church’s own logo in the header when it has one', async () => {
    renderWithApp({
      route: '/dashboard',
      session: aSession(),
      me: aMe('worker', { church: { logo_url: 'https://res.cloudinary.com/demo/image/upload/v1/ojodu' } }),
    });

    const banner = await screen.findByRole('banner');
    expect(within(banner).getByRole('img', { name: 'GCCC Ojodu logo' })).toHaveAttribute(
      'src',
      'https://res.cloudinary.com/demo/image/upload/v1/ojodu',
    );
    expect(within(banner).getAllByRole('img')).toHaveLength(1);
  });

  test('a Follow-up member sees only their own pages', async () => {
    renderWithApp({ route: '/dashboard', session: aSession(), me: aMe('worker') });

    const nav = await screen.findByRole('navigation', { name: 'Main' });
    expect(linkLabels(nav)).toEqual([
      'Home',
      'Inbox',
      'Notifications',
      'First timers',
      'Members',
      'Birthdays',
      'Events',
      'Messages',
      'My profile',
      'Visit the website',
    ]);
  });

  test('the menu is in named groups, with their profile and the website at its foot (phase O)', async () => {
    renderWithApp({ route: '/dashboard', session: aSession(), me: aMe('admin') });

    const nav = await screen.findByRole('navigation', { name: 'Main' });
    const groups = within(nav)
      .getAllByRole('list')
      .map((list) => [list.getAttribute('aria-label') ?? list.getAttribute('aria-labelledby') ?? null, list]);
    expect(groups).toHaveLength(8);
    expect(linkLabels(within(nav).getByRole('list', { name: 'People' }))).toEqual([
      'First timers',
      'Members',
      'Birthdays',
      'Calls and visits',
      'Units',
      'Join requests',
    ]);
    expect(linkLabels(within(nav).getByRole('list', { name: 'Settings' }))).toEqual([
      'Church details',
      'First-timer form',
      'Follow-up statuses',
      'Notification settings',
      'Email settings',
      'Newsletter settings',
    ]);
    // The group's name is shown, not only read out, in ink-muted: ink-subtle on the grey
    // canvas the menu sits on falls short of 4.5:1 (axe caught it; theme.test's pairs).
    expect(within(nav).getByText('Website')).toBeVisible();
    for (const name of ['People', 'Services', 'Website', 'Settings']) {
      expect(within(nav).getByText(name, { selector: 'p' })).toHaveClass('text-ink-muted');
    }
    expect(within(nav).getByRole('link', { name: 'Visit the website' })).toHaveAttribute('href', '/');
    expect(within(nav).getByRole('link', { name: 'My profile' })).toHaveAttribute('href', '/dashboard/profile');
  });

  test('the menu counts the unread conversations beside Inbox, in words too (phase M)', async () => {
    server.use(
      http.get(`${API}/conversations/unread-count`, () => HttpResponse.json({ data: { count: 3 } })),
      http.get(`${API}/notifications/unread-count`, () => HttpResponse.json({ data: { count: 4 } })),
    );
    renderWithApp({ route: '/dashboard', session: aSession(), me: aMe('worker') });

    const nav = await screen.findByRole('navigation', { name: 'Main' });
    expect(await within(nav).findByRole('link', { name: 'Inbox, 3 unread' })).toHaveAttribute('href', '/dashboard/inbox');
    // And the bell's beside its own page (phase Q).
    expect(await within(nav).findByRole('link', { name: 'Notifications, 4 unread' })).toHaveAttribute('href', '/dashboard/notifications');
    expect(within(nav).getByRole('link', { name: 'Home' })).toBeInTheDocument();
  });

  test('the current page is marked in the nav', async () => {
    renderWithApp({ route: '/dashboard/members', session: aSession(), me: aFollowUpLeader() });

    const nav = await screen.findByRole('navigation', { name: 'Main' });
    expect(within(nav).getByRole('link', { name: 'Members' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current');
  });

  test('the sidebar’s user card shows who is signed in, with their role, and opens the account page', async () => {
    renderWithApp({ route: '/dashboard', session: aSession(), me: aFollowUpLeader() });

    const card = await screen.findByRole('link', { name: /^My profile: / });
    expect(card).toHaveAttribute('href', '/dashboard/profile');
    // Its name starts with what it shows (no aria-label hiding the visible text; WCAG 2.5.3).
    expect(card).not.toHaveAttribute('aria-label');
    expect(card).toHaveAccessibleName(/^My profile: Ada Obi/);
    expect(card).toHaveTextContent('Ada Obi');
    expect(card).toHaveTextContent('Member');
  });

  test('a page the role can’t open shows no access inside the one main landmark', async () => {
    renderWithApp({ route: '/dashboard/settings/church', session: aSession(), me: aFollowUpLeader() });

    expect(
      await screen.findByRole('heading', { name: 'You don’t have access to this page' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('main')).toHaveLength(1);
  });

  test('the account menu shows who is signed in; Account opens the account page', async () => {
    const { router, user } = renderWithApp({
      route: '/dashboard',
      session: aSession(),
      me: aMe('worker'),
    });

    await user.click(await screen.findByRole('button', { name: 'Account menu: Ada Obi' }));
    const menu = await screen.findByRole('menu');
    const panel = menu.closest('[data-account-menu]');
    expect(panel).toHaveTextContent('Ada Obi');
    expect(panel).toHaveTextContent('Member');
    await user.click(screen.getByRole('menuitem', { name: 'My profile' }));

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/profile'));
  });

  test('Sign out in the account menu ends the session and lands on sign-in', async () => {
    let signedOut = false;
    server.use(
      http.post(`${API}/auth/sign-out`, () => {
        signedOut = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { router, user } = renderWithApp({
      route: '/dashboard',
      session: aSession(),
      me: aMe('worker'),
    });

    await user.click(await screen.findByRole('button', { name: 'Account menu: Ada Obi' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Sign out' }));

    await waitFor(() => expect(pathOf(router)).toBe('/sign-in'));
    expect(signedOut).toBe(true);
    expect(readSession()).toBeNull();
    expect(screen.queryByText('Your session has ended. Sign in again.')).not.toBeInTheDocument();
  });

  test('signing out shows a spinner until the server answers, then sign-in with a toast (2C item 3)', async () => {
    const answer = {};
    server.use(
      http.post(
        `${API}/auth/sign-out`,
        () =>
          new Promise((resolve) => {
            answer.send = () => resolve(new HttpResponse(null, { status: 204 }));
          }),
      ),
    );
    const { router, user } = renderWithApp({
      route: '/dashboard',
      session: aSession(),
      me: aMe('worker'),
    });

    await user.click(await screen.findByRole('button', { name: 'Account menu: Ada Obi' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Sign out' }));

    expect(await screen.findByText('Signing you out…')).toBeInTheDocument();
    expect(pathOf(router)).toBe('/dashboard');
    await waitFor(() => expect(answer.send).toBeTypeOf('function'));
    answer.send();

    await waitFor(() => expect(pathOf(router)).toBe('/sign-in'));
    expect(await screen.findByText('You’re signed out.')).toBeInTheDocument();
  });

  test('when the server can’t be reached, it stays signed in and says so (2F item 2)', async () => {
    server.use(http.post(`${API}/auth/sign-out`, () => HttpResponse.error()));
    const { router, user } = renderWithApp({
      route: '/dashboard',
      session: aSession(),
      me: aMe('worker'),
    });

    await user.click(await screen.findByRole('button', { name: 'Account menu: Ada Obi' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Sign out' }));

    expect(
      await screen.findByText('We couldn’t sign you out. Check your connection and try again.'),
    ).toBeInTheDocument();
    expect(pathOf(router)).toBe('/dashboard');
    expect(readSession()).not.toBeNull();
    expect(screen.queryByText('Signing you out…')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Account menu: Ada Obi' })).toBeInTheDocument();
  });

  test('a sign-in that had already ended counts as signed out (2F item 2)', async () => {
    server.use(
      http.post(`${API}/auth/sign-out`, () =>
        HttpResponse.json({ message: 'Unauthenticated.', code: 'unauthenticated' }, { status: 401 }),
      ),
    );
    const { router, user } = renderWithApp({
      route: '/dashboard',
      session: aSession(),
      me: aMe('worker'),
    });

    await user.click(await screen.findByRole('button', { name: 'Account menu: Ada Obi' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Sign out' }));

    await waitFor(() => expect(pathOf(router)).toBe('/sign-in'));
    expect(readSession()).toBeNull();
    expect(await screen.findByText('You’re signed out.')).toBeInTheDocument();
  });

  test('on a wide screen the menu control collapses the sidebar, and it stays collapsed', async () => {
    mockViewport(1280);
    const { user, unmount } = renderWithApp({
      route: '/dashboard',
      session: aSession(),
      me: aFollowUpLeader(),
    });

    const control = await screen.findByRole('button', { name: 'Menu' });
    expect(control).toHaveAttribute('aria-expanded', 'true');
    // An open sidebar is the normal state, so the control isn't drawn as pressed (menus are, while open).
    expect(control).not.toHaveClass('aria-expanded:bg-accent-soft');
    expect(screen.getByRole('button', { name: 'Theme' })).toHaveClass('aria-expanded:bg-accent-soft');
    await user.click(control);

    expect(control).toHaveAttribute('aria-expanded', 'false');
    expect(document.getElementById('app-sidebar')).toHaveAttribute('inert');
    // Hidden once collapsed (visibility waits for the width transition to end).
    expect(document.getElementById('app-sidebar')).toHaveClass('invisible');
    expect(getSidebarOpen()).toBe(false);

    unmount();
    renderWithApp({ route: '/dashboard', session: aSession(), me: aFollowUpLeader() });
    expect(await screen.findByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false');
  });

  test('on a phone the menu control opens the menu drawer, which Escape closes', async () => {
    mockViewport(375);
    const { user } = renderWithApp({ route: '/dashboard', session: aSession(), me: aFollowUpLeader() });

    const control = await screen.findByRole('button', { name: 'Menu' });
    await user.click(control);

    const drawer = await screen.findByRole('dialog', { name: 'Menu' });
    expect(within(drawer).getByRole('link', { name: 'Members' })).toHaveAttribute('href', '/dashboard/members');
    expect(within(drawer).getByRole('link', { name: /^My profile: / })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument());
    // react-aria gives focus back after the drawer has gone, a frame later.
    await waitFor(() => expect(control).toHaveFocus());
  });

  test('an open drawer closes when the screen widens to the sidebar (a tablet turned sideways), leaving the page usable', async () => {
    const screenSize = mockViewport(800);
    const { user } = renderWithApp({ route: '/dashboard', session: aSession(), me: aFollowUpLeader() });
    await user.click(await screen.findByRole('button', { name: 'Menu' }));
    expect(await screen.findByRole('dialog', { name: 'Menu' })).toBeInTheDocument();

    act(() => screenSize.setWidth(1280));

    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument());
    expect(screen.getByRole('main')).not.toHaveAttribute('inert');
    expect(screen.getByRole('main').closest('[inert]')).toBeNull();

    // Back below 1024px, the drawer stays closed until asked for.
    act(() => screenSize.setWidth(800));
    expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument();
  });

  test('choosing a quick-add item from the phone drawer closes the drawer', async () => {
    mockViewport(375);
    const { router, user } = renderWithApp({ route: '/dashboard', session: aSession(), me: aMe('admin') });
    await user.click(await screen.findByRole('button', { name: 'Menu' }));
    const drawer = await screen.findByRole('dialog', { name: 'Menu' });

    await user.click(within(drawer).getByRole('button', { name: 'New' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Add a member' }));

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/members/new'));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument());
    // The page loads lazily; its first render in a busy test worker can take over 3s, after a full Home (phase F).
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Add a member' }, { timeout: 5000 }),
    ).toBeInTheDocument();
  });

  test('a long church name and a long email truncate or wrap instead of widening the page', async () => {
    renderWithApp({
      route: '/dashboard',
      session: aSession(),
      me: aFollowUpLeader({
        church: { name: 'The Glorious Church of the Redeemed Saints Lagos Mainland' },
        account: { email: 'oluwaseun.adebayo.followup@longmail-example.test' },
      }),
    });

    const banner = await screen.findByRole('banner');
    const name = 'The Glorious Church of the Redeemed Saints Lagos Mainland';
    expect(within(banner).getAllByTitle(name)[0]).toHaveTextContent(name);
    expect(within(banner).getAllByTitle(name)[0]).toHaveClass('truncate');
    const card = screen.getByRole('link', { name: /^My profile: / });
    expect(within(card).getByText('oluwaseun.adebayo.followup@longmail-example.test')).toHaveClass(
      'break-all',
    );
  });

  test('the footer is the church’s logo and its copyright, nothing else (phase O)', async () => {
    // The church's details carry an address and contacts; the dashboard's footer shows none of them.
    server.use(
      http.get(`${API}/church/profile`, () =>
        HttpResponse.json({ data: aChurchProfile({ contact_email: 'hello@gcccibadan.org', tagline: 'A family of faith' }) }),
      ),
    );
    renderWithApp({ route: '/dashboard', session: aSession(), me: aMe('worker') });

    const footer = await screen.findByRole('contentinfo');
    expect(footer).toHaveTextContent(`© ${new Date().getFullYear()} GCCC Ojodu. All rights reserved.`);
    // The GCCC mark on its white tile (the image has a white background, so it can't be faded onto dark).
    expect(within(footer).getByRole('img', { name: 'GCCC Ojodu logo' })).toHaveAttribute('src', '/images/logo/gccc.png');
    expect(within(footer).queryByRole('link')).not.toBeInTheDocument();
    expect(within(footer).queryByRole('list')).not.toBeInTheDocument();
    await waitFor(() => expect(footer).not.toHaveTextContent('hello@gcccibadan.org'));
    expect(footer).not.toHaveTextContent('A family of faith');
  });
});

describe('a super admin (phase A)', () => {
  test('works in the same app as everyone, with every admin page and their role on the card', async () => {
    renderWithApp({ route: '/dashboard', session: aSession(), me: aMe('super_admin') });

    const card = await screen.findByRole('link', { name: /^My profile: / });
    expect(card).toHaveTextContent('Super admin');
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).getByRole('link', { name: 'Church details' })).toHaveAttribute('href', '/dashboard/settings/church');
    expect(within(nav).queryByRole('link', { name: 'Churches' })).not.toBeInTheDocument();
  });
});

describe('public layout', () => {
  test('shows the GCCC Ibadan logo above the page, inside the main landmark (phase A)', async () => {
    renderWithApp({ route: '/sign-in' });

    const main = await screen.findByRole('main');
    expect(within(main).getByRole('img', { name: 'GCCC Ibadan logo' })).toHaveAttribute('src', '/images/logo/gccc.png');
    expect(await within(main).findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  test('follows the device switching to dark while the page is open (theme left on System)', async () => {
    const os = mockColourScheme(false);
    renderWithApp({ route: '/sign-in' });
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();

    act(() => os.setPrefersDark(true));

    expect(document.documentElement).toHaveClass('dark');
    document.documentElement.classList.remove('dark');
  });
});
