// The sign-in token. This module is the only code that reads or writes it
// (security.md): one localStorage key, cleared on sign-out, expiry or a 401.
// Other tabs follow through the "storage" event.

export const SESSION_KEY = 'gccc_followup.session';

// Phase A: one kind of account; the stored `kind` stays for sessions saved before.
const KINDS = ['staff'];

/** @typedef {'staff'} SessionKind */
/** @typedef {{ token: string, expires_at: string, kind: SessionKind }} StoredSession */
/** @typedef {'signed-out' | 'expired' | 'password-changed'} ClearReason */

/** @type {Set<(reason: ClearReason) => void>} */
const listeners = new Set();

const notify = (/** @type {ClearReason} */ reason) => listeners.forEach((listener) => listener(reason));

const storage = () => {
  try {
    return window.localStorage;
  } catch {
    return null; // storage blocked (private mode, policy)
  }
};

const remove = () => {
  try {
    storage()?.removeItem(SESSION_KEY);
  } catch {
    // nothing to remove
  }
};

const isSession = (value) =>
  value !== null &&
  typeof value === 'object' &&
  typeof value.token === 'string' &&
  value.token !== '' &&
  typeof value.expires_at === 'string' &&
  !Number.isNaN(Date.parse(value.expires_at)) &&
  KINDS.includes(value.kind);

/**
 * The stored session, or null when there is none, it is malformed, or it has
 * expired (an expired one is cleared and listeners are told "expired").
 * @returns {StoredSession | null}
 */
export const readSession = () => {
  let raw = null;
  try {
    raw = storage()?.getItem(SESSION_KEY) ?? null;
  } catch {
    return null;
  }
  if (raw === null) return null;

  let value;
  try {
    value = JSON.parse(raw);
  } catch {
    remove();
    return null;
  }
  if (!isSession(value)) {
    remove();
    return null;
  }
  if (Date.parse(value.expires_at) <= Date.now()) {
    clearSession('expired');
    return null;
  }
  return { token: value.token, expires_at: value.expires_at, kind: value.kind };
};

/**
 * Stores the session after a successful sign-in.
 * @param {StoredSession} session
 */
export const saveSession = (session) => {
  try {
    storage()?.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Without storage the user stays signed in for this page view only.
  }
};

/**
 * Removes the session and tells listeners why.
 * @param {ClearReason} [reason]
 */
export const clearSession = (reason = 'signed-out') => {
  remove();
  notify(reason);
};

/**
 * Calls `listener` whenever the session is cleared, here or in another tab.
 * @param {(reason: ClearReason) => void} listener
 * @returns {() => void} stops listening
 */
export const onSessionCleared = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === SESSION_KEY && event.newValue === null) notify('signed-out');
  });
}
