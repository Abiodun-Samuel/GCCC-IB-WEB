import { vi } from 'vitest';

/**
 * Stands in for `window.matchMedia`. As in browsers, every call returns a new
 * MediaQueryList, and a listener added to one is removed only from that one.
 * @param {(media: string) => boolean} answer whether a media query matches now
 */
function stubMatchMedia(answer) {
  const lists = [];
  vi.stubGlobal(
    'matchMedia',
    vi.fn((media) => {
      const listeners = new Set();
      const list = {
        media,
        get matches() {
          return answer(media);
        },
        addEventListener: (_, listener) => listeners.add(listener),
        removeEventListener: (_, listener) => listeners.delete(listener),
      };
      lists.push({ list, listeners });
      return list;
    }),
  );
  return {
    /** Fires `change` on every list, as a browser does when the answers change. */
    fireChange() {
      for (const { list, listeners } of lists)
        for (const listener of [...listeners]) listener({ matches: list.matches });
    },
    listenerCount: () => lists.reduce((count, { listeners }) => count + listeners.size, 0),
  };
}

/**
 * A screen this wide: `(min-width: Npx)` queries answer for the width;
 * anything else (such as the OS colour scheme) answers false. Returns a
 * control to change the width, as rotating a tablet or resizing a window does.
 * @param {number} width
 */
export function mockViewport(width) {
  let current = width;
  const media = stubMatchMedia((query) => {
    const minWidth = query.match(/\(min-width:\s*(\d+)px\)/);
    return minWidth ? current >= Number(minWidth[1]) : false;
  });
  return {
    /** @param {number} next */
    setWidth(next) {
      current = next;
      media.fireChange();
    },
  };
}

/**
 * Stands in for `window.matchMedia('(prefers-color-scheme: dark)')`, which
 * jsdom doesn't have. Returns a control to flip the OS setting and fire the
 * change listeners, as a browser does when the OS switches theme.
 * @param {boolean} prefersDark
 */
export function mockColourScheme(prefersDark) {
  let dark = prefersDark;
  const media = stubMatchMedia(() => dark);
  return {
    /** @param {boolean} next */
    setPrefersDark(next) {
      dark = next;
      media.fireChange();
    },
    listenerCount: media.listenerCount,
  };
}
