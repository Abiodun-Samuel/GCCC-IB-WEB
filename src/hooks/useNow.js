import { useSyncExternalStore } from 'react';

const MINUTE = 60_000;
const listeners = new Set();
let now = Date.now();
let timer = null;

const tick = () => {
  now = Date.now();
  for (const listener of listeners) listener();
};

function subscribe(listener) {
  if (listeners.size === 0) {
    timer = setInterval(tick, MINUTE);
    // Catch up if the page sat unused since the last reading.
    queueMicrotask(tick);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) clearInterval(timer);
  };
}

const read = () => now;

/**
 * The current time in milliseconds, refreshed every minute, so "5 minutes
 * ago" stays true while a page is open. Rendering stays pure (no Date.now()
 * during render).
 * @returns {number}
 */
export const useNow = () => useSyncExternalStore(subscribe, read);
