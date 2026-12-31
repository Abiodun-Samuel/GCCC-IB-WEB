import { Outlet, ScrollRestoration } from 'react-router';

/**
 * A page's scroll place is kept by its path, so a list's filters (the search)
 * never jump it. The long homepage is kept by visit instead: Back returns to
 * where it was, but a link to it (its logo, Home) starts at the top.
 */
const byPath = (location) => (location.pathname === '/' ? location.key : location.pathname);

/**
 * The root of every route. React Router's own ScrollRestoration: a new page
 * starts at its top (as the old site's ScrollToTop did), so leaving the long
 * homepage doesn't land part-way down; Back and Forward return to where the
 * page was; a jump to a #section is left to the browser.
 */
export function RouteRoot() {
  return (
    <>
      <Outlet />
      <ScrollRestoration getKey={byPath} />
    </>
  );
}
