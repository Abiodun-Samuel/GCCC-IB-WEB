import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest, onPasswordChangeRequired } from '@/lib/api/client';
import { isApiError } from '@/lib/api/errors';
import { clearSession, onSessionCleared, readSession, saveSession } from '@/lib/api/token';

/**
 * @typedef {{ status: 'loading' }
 *   | { status: 'signed-out', reason?: import('@/lib/api/token').ClearReason }
 *   | { status: 'error', error: unknown, retry: () => void }
 *   | { status: 'staff', me: object }} SessionState `staff`: signed in (phase A: one kind of account)
 */

const SessionContext = createContext(null);

/** The query key for the signed-in account. */
export const meKey = () => ['me'];

/**
 * Holds who is signed in: the stored token and the account it belongs to.
 * Signs out here when the token is cleared anywhere (a 401, another tab).
 */
export function SessionProvider({ children }) {
  const queryClient = useQueryClient();
  const [stored, setStored] = useState(() => readSession());
  const [reason, setReason] = useState(undefined);

  useEffect(
    () =>
      onSessionCleared((why) => {
        setStored(null);
        setReason(why);
        queryClient.clear();
      }),
    [queryClient],
  );

  // The API says a password must be chosen first: the guards then send them to choose one (phase B).
  useEffect(
    () =>
      onPasswordChangeRequired(() =>
        queryClient.setQueryData(meKey(), (current) =>
          current ? { ...current, access: { ...current.access, must_change_password: true } } : current,
        ),
      ),
    [queryClient],
  );

  const me = useQuery({
    queryKey: meKey(),
    queryFn: ({ signal }) => apiRequest('me', { signal }).then((body) => body.data),
    enabled: Boolean(stored),
  });

  const startSession = useCallback(
    (tokenData) => {
      const session = { token: tokenData.token, expires_at: tokenData.expires_at, kind: 'staff' };
      saveSession(session);
      queryClient.setQueryData(meKey(), tokenData.account);
      setReason(undefined);
      setStored(session);
    },
    [queryClient],
  );

  const signOut = useCallback(async ({ everywhere = false, evenIfUnreachable = false } = {}) => {
    const current = readSession();
    let signedOut = true;
    try {
      if (current) await apiRequest(everywhere ? 'signOutEverywhere' : 'signOut');
    } catch (error) {
      // A sign-in that had already ended is signed out; otherwise it stays (2F item 2).
      signedOut = isApiError(error) && error.status === 401;
    }
    if (signedOut || evenIfUnreachable) clearSession('signed-out');
    return { signedOut };
  }, []);

  /** @type {SessionState} */
  const state = useMemo(() => {
    if (!stored) return { status: 'signed-out', reason };
    if (me.data) return { status: stored.kind, me: me.data };
    if (me.isError) return { status: 'error', error: me.error, retry: () => me.refetch() };
    return { status: 'loading' };
  }, [stored, reason, me]);

  const value = useMemo(() => ({ state, startSession, signOut }), [state, startSession, signOut]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

const useSessionContext = () => {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSession must be used inside SessionProvider.');
  return context;
};

/** @returns {SessionState} */
export const useSession = () => useSessionContext().state;

/**
 * `endSession(reason)` ends the session here without calling the API, for when
 * the server has already revoked the token (a password change).
 * `signOut` ends the session when the API confirms (or the sign-in had already ended); with
 * `evenIfUnreachable` it ends it on this device whatever happens.
 * @returns {{ startSession: (tokenData: object) => void, signOut: (options?: { everywhere?: boolean, evenIfUnreachable?: boolean }) => Promise<{ signedOut: boolean }>, endSession: (reason: import('@/lib/api/token').ClearReason) => void }}
 */
export const useSessionActions = () => {
  const { startSession, signOut } = useSessionContext();
  return { startSession, signOut, endSession: clearSession };
};
