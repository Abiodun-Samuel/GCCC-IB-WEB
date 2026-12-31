import { useEffect, useRef } from 'react';
import { usePageTitle } from './usePageTitle';

// The first page shown keeps the browser's own focus; every page opened after
// it moves focus to its heading, so screen reader users hear where they are.
let appHasShownAPage = false;

/**
 * For a page's one h1: names the browser tab and, on every page after the
 * first, moves focus to the heading. Put the returned ref on the h1 (with
 * tabIndex={-1}).
 * @param {string} title the tab's title
 * @returns {import('react').RefObject<HTMLHeadingElement | null>}
 */
export function usePageHeading(title) {
  const heading = useRef(null);
  usePageTitle(title);

  useEffect(() => {
    // Where the page is scrolled to is the router's (RouteRoot): the top, back where it was, or a link's #section.
    if (appHasShownAPage) heading.current?.focus({ preventScroll: true });
    appHasShownAPage = true;
  }, []);

  return heading;
}
