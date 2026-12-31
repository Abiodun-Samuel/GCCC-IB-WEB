import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';
import { CONTROL_BLOCK, TOUCH_SQUARE } from '@/components/ui/controlSize';
import { aChurchProfile, aMe } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// The homepage's chunks are large (framer-motion, the sections): its first wait allows for a busy, parallel run.
const FIRST = { timeout: 10_000 };

/** What a server without the church yet answers (phase N): its details never load. */
const NO_CHURCH = { message: 'The church’s details haven’t been added to this server yet.', code: 'church_not_set_up' };

// Phase H: the old homepage's header and footer, on this app's pages and the church's details.
describe('the homepage’s header and footer', () => {
  test('a visitor can sign in; the Forms link opens the church’s forms page', async () => {
    renderWithApp({ route: '/' });

    const signIns = await screen.findAllByRole('link', { name: /Sign In/ }, FIRST);
    for (const link of signIns) expect(link).toHaveAttribute('href', '/sign-in');
    const forms = screen.getAllByRole('link', { name: /Forms/ });
    for (const link of forms) {
      expect(link).toHaveAttribute('href', '/forms');
      expect(link).not.toHaveAttribute('target');
    }
  });

  test('the signed in get the app’s own account menu: Dashboard, My profile, Sign out', async () => {
    let signedOut = false;
    server.use(
      http.post(`${API}/auth/sign-out`, () => {
        signedOut = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user, router } = renderWithApp({ route: '/', session: aSession(), me: aMe('worker') });

    await user.click((await screen.findAllByRole('button', { name: 'Account menu: Ada Obi' }, FIRST))[0]);
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Dashboard', 'My profile', 'Sign out']);
    await user.click(screen.getByRole('menuitem', { name: 'Dashboard' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard'));

    await router.navigate('/');
    await user.click((await screen.findAllByRole('button', { name: 'Account menu: Ada Obi' }, FIRST))[0]);
    await user.click(screen.getByRole('menuitem', { name: 'Sign out' }));
    await waitFor(() => expect(signedOut).toBe(true));
    expect((await screen.findAllByRole('link', { name: /Sign In/ })).length).toBeGreaterThan(0);
  });

  test('a sign-out that can’t reach the server says so, and leaves them signed in', async () => {
    server.use(http.post(`${API}/auth/sign-out`, () => HttpResponse.error()));
    const { user } = renderWithApp({ route: '/', session: aSession(), me: aMe('worker') });

    await user.click((await screen.findAllByRole('button', { name: 'Account menu: Ada Obi' }, FIRST))[0]);
    await user.click(screen.getByRole('menuitem', { name: 'Sign out' }));

    expect(await screen.findByText('We couldn’t sign you out. Check your connection and try again.')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Account menu: Ada Obi' }).length).toBeGreaterThan(0);
  });

  test('Escape closes the account menu and gives focus back to its button', async () => {
    const { user } = renderWithApp({ route: '/', session: aSession(), me: aMe('worker') });
    const account = (await screen.findAllByRole('button', { name: 'Account menu: Ada Obi' }, FIRST))[0];

    await user.click(account);
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await user.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    expect(account).toHaveFocus();
  });

  test('past 500px down, a Back to top button takes them up again', async () => {
    const { user } = renderWithApp({ route: '/' });
    await screen.findAllByRole('link', { name: /Sign In/ }, FIRST);
    expect(screen.queryByRole('button', { name: 'Back to top' })).not.toBeInTheDocument();

    const pageYOffset = vi.spyOn(window, 'pageYOffset', 'get').mockReturnValue(800);
    fireEvent.scroll(window);
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    await user.click(await screen.findByRole('button', { name: 'Back to top' }));

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    pageYOffset.mockRestore();
  });

  test('the page never glides on its own: moving between pages jumps to their top', async () => {
    renderWithApp({ route: '/' });
    await screen.findAllByRole('link', { name: /Sign In/ }, FIRST);

    expect(document.documentElement.style.scrollBehavior).not.toBe('smooth');
  });

  test('arriving at /#about (from the forms page) hands About the focus', async () => {
    renderWithApp({ route: '/#about' });

    await waitFor(() => expect(document.activeElement).toBe(document.getElementById('about')), FIRST);
  });

  test('Back to top keeps clear of a notch and the home bar, and jumps under reduced motion', async () => {
    const { user } = renderWithApp({ route: '/' });
    await screen.findAllByRole('link', { name: /Sign In/ }, FIRST);
    const pageYOffset = vi.spyOn(window, 'pageYOffset', 'get').mockReturnValue(800);
    fireEvent.scroll(window);
    const reduce = vi.spyOn(window, 'matchMedia').mockImplementation((media) => ({
      matches: media === '(prefers-reduced-motion: reduce)',
      media,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
    }));
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    const button = await screen.findByRole('button', { name: 'Back to top' });
    expect(button.parentElement.className).toContain('env(safe-area-inset-bottom)');
    expect(button.parentElement.className).toContain('env(safe-area-inset-right)');
    await user.click(button);

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    reduce.mockRestore();
    pageYOffset.mockRestore();
  });

  test('its controls are the app’s own, a control’s size on touch screens', async () => {
    renderWithApp({ route: '/', session: aSession(), me: aMe('worker') });
    await screen.findAllByRole('button', { name: 'Account menu: Ada Obi' }, FIRST);

    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveClass(TOUCH_SQUARE);
    for (const theme of screen.getAllByRole('button', { name: 'Theme' })) expect(theme).toHaveClass(TOUCH_SQUARE);
    for (const account of screen.getAllByRole('button', { name: 'Account menu: Ada Obi' })) {
      expect(account).toHaveClass(...CONTROL_BLOCK.md.split(' '));
    }
  });

  test('the app’s pages after the homepage jump to their top, never glide', async () => {
    const { router } = renderWithApp({ route: '/', session: aSession(), me: aMe('worker') });
    await screen.findAllByRole('button', { name: 'Account menu: Ada Obi' }, FIRST);

    await router.navigate('/dashboard/profile');
    await screen.findByRole('heading', { level: 1, name: 'My profile' }, FIRST);

    expect(document.documentElement.style.scrollBehavior).toBe('');
  });

  test('the church’s own logo, name and story lead the header, About and the footer', async () => {
    server.use(
      http.get(`${API}/church/profile`, () =>
        HttpResponse.json({
          data: aChurchProfile({
            name: 'GCCC Bodija',
            short_name: 'GCCC Bo',
            logo_url: 'https://res.cloudinary.com/demo/image/upload/logo.png',
            about: 'We are a family on mission.\n\nWe love God and people.',
            city: 'Ibadan',
            state: 'Oyo',
          }),
        }),
      ),
    );
    renderWithApp({ route: '/' });

    const logos = await screen.findAllByRole('img', { name: 'GCCC Bodija logo' }, FIRST);
    expect(logos[0]).toHaveAttribute('src', 'https://res.cloudinary.com/demo/image/upload/logo.png');
    expect(await screen.findAllByText('We are a family on mission.')).not.toHaveLength(0);
    expect(screen.getAllByText('We love God and people.')).not.toHaveLength(0);
    expect(screen.queryByText(/GCCCIBADAN|Glory Centre Community Church/)).not.toBeInTheDocument();
    expect(within(screen.getByRole('contentinfo')).getByText(/© \d{4} GCCC Bodija/)).toBeInTheDocument();
  });

  test('when the church’s details can’t load, the app’s name and mark stand in', async () => {
    server.use(http.get(`${API}/church/profile`, () => HttpResponse.json(NO_CHURCH, { status: 503 })));
    renderWithApp({ route: '/' });

    expect((await screen.findAllByRole('img', { name: 'GCCC Ibadan logo' }, FIRST)).length).toBeGreaterThan(0);
    expect(screen.queryByText(/undefined/)).not.toBeInTheDocument();
  });

  test.each(['/', '/sermons', '/privacy', '/forms', '/contact'])('%s ends with the same footer: the globe’s part, the newsletter and the links', async (route) => {
    renderWithApp({ route });

    const footer = within(await screen.findByRole('contentinfo', {}, FIRST));
    for (const name of ['Find Your Way Home', 'Get Our Newsletter']) expect(footer.getByRole('region', { name })).toBeInTheDocument();
    expect(footer.getByRole('list', { name: 'Pages' })).toBeInTheDocument();
  });

  test('the footer reaches the church through its details', async () => {
    server.use(
      http.get(`${API}/church/profile`, () =>
        HttpResponse.json({
          data: aChurchProfile({
            address: '13 Ayo Oluwole Street',
            city: 'Ibadan',
            contact_phone: '+2347068727719',
            contact_email: 'hello@example.org',
            socials: [{ network: 'instagram', label: 'Instagram', url: 'https://instagram.com/gccc' }],
          }),
        }),
      ),
    );
    renderWithApp({ route: '/privacy' });

    const footer = await screen.findByRole('contentinfo', {}, FIRST);
    expect(await within(footer).findByRole('link', { name: '0706 872 7719' })).toHaveAttribute(
      'href',
      'tel:+2347068727719',
    );
    expect(within(footer).getByRole('link', { name: 'hello@example.org' })).toHaveAttribute(
      'href',
      'mailto:hello@example.org',
    );
    expect(within(footer).getByRole('link', { name: 'Instagram (opens in a new tab)' })).toHaveAttribute(
      'href',
      'https://instagram.com/gccc',
    );
    expect(within(footer).getByRole('link', { name: /^Get directions/ })).toHaveAttribute(
      'href',
      expect.stringContaining('13%20Ayo%20Oluwole%20Street'),
    );
  });

  test('the footer maps the church, even with no street address', async () => {
    server.use(
      http.get(`${API}/church/profile`, () =>
        HttpResponse.json({ data: aChurchProfile({ name: 'Glory Christian Community Church', address: null, city: null }) }),
      ),
    );
    renderWithApp({ route: '/privacy' });

    const footer = await screen.findByRole('contentinfo', {}, FIRST);
    const map = await waitFor(() => {
      const frame = footer.querySelector('iframe');
      expect(frame).not.toBeNull();
      return frame;
    });
    expect(map.getAttribute('src')).toContain(encodeURIComponent('Glory Christian Community Church'));
    expect(within(footer).getByRole('link', { name: /^Get directions/ })).toBeInTheDocument();
  });

  test('when the church’s details can’t load, the footer has no empty map or contacts', async () => {
    server.use(http.get(`${API}/church/profile`, () => HttpResponse.json(NO_CHURCH, { status: 503 })));
    renderWithApp({ route: '/privacy' });

    const footer = await screen.findByRole('contentinfo', {}, FIRST);
    expect(footer.querySelector('iframe')).toBeNull();
    expect(within(footer).queryByRole('link', { name: /Get directions/ })).not.toBeInTheDocument();
    expect(within(footer).queryByRole('link', { name: /@|^0\d/ })).not.toBeInTheDocument();
  });
});
