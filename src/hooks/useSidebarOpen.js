import { useSyncExternalStore } from 'react';
import { getSidebarOpen, setSidebarOpen, SIDEBAR_KEY } from '@/lib/theme/preferences';

// Shared by every user of the hook on the page, and across tabs through the
// storage event. Held in memory too, so collapsing works even when storage is
// blocked; forgotten when nothing uses it.
const listeners = new Set();
let open = null;

const read = () => (open ??= getSidebarOpen());

function subscribe(listener) {
  const onStorage = (event) => {
    if (event.key === SIDEBAR_KEY) {
      open = getSidebarOpen();
      listener();
    }
  };
  listeners.add(listener);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
    if (listeners.size === 0) open = null;
  };
}

/**
 * Whether the wide-screen sidebar is open, and a toggle. Remembered on this device.
 * @returns {[boolean, () => void]}
 */
export function useSidebarOpen() {
  const value = useSyncExternalStore(subscribe, read);
  const toggle = () => {
    open = !read();
    setSidebarOpen(open);
    for (const listener of listeners) listener();
  };
  return [value, toggle];
}
