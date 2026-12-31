import { useState } from 'react';

/** The logos downloaded since the app opened: one of them needs no placeholder where it's drawn next. */
const downloaded = new Set();

/**
 * Whether a logo's picture has downloaded, for the placeholder that holds its
 * room until then.
 * @param {string | null | undefined} url
 * @returns {{ status: 'waiting' | 'ready' | 'failed', onLoad: () => void, onError: () => void }}
 *   `onLoad` and `onError` go on its `<img>`
 */
export function useLogoPicture(url) {
  // Kept with its address, so a new logo starts again.
  const [outcome, setOutcome] = useState({ url: null, status: 'waiting' });
  const unseen = downloaded.has(url) ? 'ready' : 'waiting';

  return {
    status: outcome.url === url ? outcome.status : unseen,
    onLoad: () => {
      downloaded.add(url);
      setOutcome({ url, status: 'ready' });
    },
    onError: () => setOutcome({ url, status: 'failed' }),
  };
}
