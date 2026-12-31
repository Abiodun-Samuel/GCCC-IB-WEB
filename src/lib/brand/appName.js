import { useSyncExternalStore } from 'react';

/** The app's name until the church's details load: the church it serves (phase A, one church). */
export const APP_NAME = 'GCCC Ibadan';

let current = APP_NAME;
const listeners = new Set();

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/**
 * Names the app after the church once its details load (round
 * C2), for page titles. A store of its own, so shared hooks need no feature.
 * @param {string | null | undefined} name
 */
export function setAppName(name) {
  const next = name || APP_NAME;
  if (next === current) return;
  current = next;
  listeners.forEach((listener) => listener());
}

/** The app's name: the church's once known, else APP_NAME. */
export const useAppName = () =>
  useSyncExternalStore(
    subscribe,
    () => current,
    () => current,
  );
