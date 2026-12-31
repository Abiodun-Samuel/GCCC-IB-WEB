import { screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { renderWithApp } from '@/test/render';
import { RouteError } from '@/app/pages';
import { routes } from '@/app/router';

function Boom() {
  throw new Error('kaboom');
}

describe('App', () => {
  test('an unknown address shows "Page not found", in the other pages’ frame (phase Q)', async () => {
    renderWithApp({ route: '/no-such-page' });
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to the start' })).toBeInTheDocument();
  });

  test('a crashing page shows the error boundary, centred on the screen', async () => {
    renderWithApp({
      route: '/boom',
      routeList: [{ path: '/boom', element: <Boom />, errorElement: <RouteError /> }, ...routes],
    });

    expect(await screen.findByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveClass('grid', 'min-h-dvh', 'place-items-center');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  test('a page that fails while offline (e.g. its code can’t download) says so', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    renderWithApp({
      route: '/boom',
      routeList: [{ path: '/boom', element: <Boom />, errorElement: <RouteError /> }, ...routes],
    });

    expect(await screen.findByRole('heading', { name: 'You’re offline' })).toBeInTheDocument();
    expect(screen.getByText('Check your connection, then try again.')).toBeInTheDocument();
  });

  test('while a page’s code is still downloading on first load, it shows the loading screen rather than nothing', async () => {
    const withSlowSignIn = (list) =>
      list.map((route) => ({
        ...route,
        ...(route.path === '/sign-in' ? { lazy: () => new Promise(() => {}) } : {}),
        ...(route.children ? { children: withSlowSignIn(route.children) } : {}),
      }));
    renderWithApp({ route: '/sign-in', routeList: withSlowSignIn(routes) });

    expect(await screen.findByText('Loading', { selector: '.sr-only' })).toBeInTheDocument();
  });

  test('a signed-out visitor to the home address sees the homepage, with a way to sign in', async () => {
    renderWithApp({ route: '/' });
    // The homepage's chunks are large: the first wait allows for a busy, parallel run.
    expect((await screen.findAllByRole('link', { name: /Sign In/ }, { timeout: 10_000 }))[0]).toHaveAttribute('href', '/sign-in');
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });
});
