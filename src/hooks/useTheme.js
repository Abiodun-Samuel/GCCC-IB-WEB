import { useSyncExternalStore } from 'react';
import { getThemeChoice, setThemeChoice } from '@/lib/theme/preferences';
import { applyTheme, resolveTheme } from '@/lib/theme/theme';

const DARK_QUERY = '(prefers-color-scheme: dark)';

// One store for the page, so every theme control shows the same thing.
const listeners = new Set();
let state = null;

// One MediaQueryList for the page: each matchMedia() call returns a new one,
// and a listener can only be removed from the list it was added to.
let darkQuery = null;
const osDarkQuery = () => (typeof window.matchMedia === 'function' ? (darkQuery ??= window.matchMedia(DARK_QUERY)) : null);
const osPrefersDark = () => osDarkQuery()?.matches ?? false;

function read() {
  state ??= { choice: getThemeChoice(), resolved: resolveTheme(getThemeChoice(), osPrefersDark()) };
  return state;
}

function show(choice) {
  state = { choice, resolved: resolveTheme(choice, osPrefersDark()) };
  applyTheme(state.resolved);
  for (const listener of listeners) listener();
}

// While the choice is System, follow the OS when it switches (at sunset, say).
const onOsChange = () => {
  if (read().choice === 'system') show('system');
};

function subscribe(listener) {
  if (listeners.size === 0) {
    osDarkQuery()?.addEventListener('change', onOsChange);
    // The OS may have switched while nothing was listening: show what's current.
    applyTheme(read().resolved);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      osDarkQuery()?.removeEventListener('change', onOsChange);
      darkQuery = null;
      state = null;
    }
  };
}

/**
 * The theme: what was chosen (light, dark or system), what is showing, and a
 * way to choose. Choosing is remembered on this device.
 * @returns {{ choice: import('@/lib/theme/preferences').ThemeChoice, resolved: 'light' | 'dark', setChoice: (choice: import('@/lib/theme/preferences').ThemeChoice) => void }}
 */
export function useTheme() {
  const { choice, resolved } = useSyncExternalStore(subscribe, read);
  return {
    choice,
    resolved,
    setChoice: (next) => {
      setThemeChoice(next);
      show(next);
    },
  };
}
