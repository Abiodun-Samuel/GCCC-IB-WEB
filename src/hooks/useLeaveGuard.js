import { useCallback, useRef } from 'react';
import { useBeforeUnload, useBlocker } from 'react-router';

/**
 * Asks before leaving a page with changes not saved (phase Q item 6): a move
 * to another page waits for `leave` or `stay`, and closing or reloading the
 * tab gets the browser's own question. After a save, `allow` lets the page's
 * own move through.
 * @param {boolean} unsaved whether there are changes not saved
 * @returns {{ asking: boolean, leave: () => void, stay: () => void, allow: () => void }}
 */
export function useLeaveGuard(unsaved) {
  const allowed = useRef(false);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => unsaved && !allowed.current && currentLocation.pathname !== nextLocation.pathname,
  );
  useBeforeUnload(
    useCallback(
      (event) => {
        if (!unsaved || allowed.current) return;
        event.preventDefault();
        // Older Safari asks only when this is set too.
        event.returnValue = true;
      },
      [unsaved],
    ),
  );

  return {
    asking: blocker.state === 'blocked',
    leave: () => blocker.proceed?.(),
    stay: () => blocker.reset?.(),
    allow: () => {
      allowed.current = true;
    },
  };
}
