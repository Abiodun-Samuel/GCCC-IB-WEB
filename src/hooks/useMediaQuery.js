import { useCallback, useSyncExternalStore } from 'react';

const hasMedia = () => typeof window.matchMedia === 'function';

/**
 * Whether a media query matches the screen now, kept up to date as it
 * changes (a window resized, a tablet turned). Without matchMedia every
 * query matches, so a page draws its wide layout. (Tests have a stand-in
 * that answers false, see src/test/setup.js; mockViewport sets a width.)
 * @param {string} query e.g. '(min-width: 1280px)'
 * @returns {boolean}
 */
export function useMediaQuery(query) {
  // One subscription per query, not one per render.
  const subscribe = useCallback(
    (onChange) => {
      if (!hasMedia()) return () => {};
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => !hasMedia() || window.matchMedia(query).matches);
}
