import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { createQueryClient, Providers } from '@/app/providers';
import { routes } from '@/app/router';
import { saveSession } from '@/lib/api/token';
import { API, server } from './server';

// Every page and signed-in layout is a lazy route, and their first import
// (react-aria, zod, React Hook Form) can block for seconds when test files run
// in parallel, past Testing Library's 1s wait. Loading each lazy route once
// here keeps that out of the tests' timing; the router still goes through
// the same lazy routes, which then resolve at once.
const lazyLoaders = (list) =>
  list.flatMap((route) => [route.lazy, ...lazyLoaders(route.children ?? [])]).filter(Boolean);
await Promise.all(lazyLoaders(routes).map((load) => load()));

/** A stored session for tests (phase A: one kind of session). */
export const aSession = () => ({
  token: '1|test-token',
  expires_at: new Date(Date.now() + 3600 * 1000).toISOString(),
  kind: 'staff',
});

/**
 * Mounts the real app (providers + router) at `route`. With `session`, it's
 * stored first; with `me`, /me answers with it.
 * @param {{ route?: string, session?: object, me?: object, routeList?: object[] }} [options]
 */
export function renderWithApp({ route = '/', session, me, routeList = routes } = {}) {
  if (session) saveSession(session);
  if (me) {
    server.use(http.get(`${API}/me`, () => HttpResponse.json({ data: me })));
  }

  const queryClient = createQueryClient({ retry: false });
  const router = createMemoryRouter(routeList, { initialEntries: [route] });
  const utils = render(
    <Providers queryClient={queryClient}>
      <RouterProvider router={router} />
    </Providers>,
  );

  return { ...utils, router, queryClient, user: userEvent.setup() };
}

/** The router's current path. */
export const pathOf = (router) => router.state.location.pathname;
