import { afterEach, describe, expect, test, vi } from 'vitest';
import { clearSession, onSessionCleared, readSession, saveSession, SESSION_KEY } from './token';

const future = () => new Date(Date.now() + 60 * 60 * 1000).toISOString();
const SESSION = { token: '1|abc', expires_at: future(), kind: 'staff' };

describe('the session token', () => {
  afterEach(() => clearSession());

  test('saves and reads a session', () => {
    saveSession(SESSION);
    expect(readSession()).toEqual(SESSION);
    expect(SESSION_KEY).toBe('gccc_followup.session');
  });

  test('an expired session reads as null and is cleared, telling listeners why', () => {
    const listener = vi.fn();
    const stop = onSessionCleared(listener);
    saveSession({ ...SESSION, expires_at: new Date(Date.now() - 1000).toISOString() });

    expect(readSession()).toBeNull();
    expect(window.localStorage.getItem(SESSION_KEY)).toBeNull();
    expect(listener).toHaveBeenCalledWith('expired');
    stop();
  });

  test('malformed or incomplete data reads as null', () => {
    window.localStorage.setItem(SESSION_KEY, '{not json');
    expect(readSession()).toBeNull();
    window.localStorage.setItem(SESSION_KEY, JSON.stringify({ token: 'x', kind: 'staff' }));
    expect(readSession()).toBeNull();
    window.localStorage.setItem(SESSION_KEY, JSON.stringify({ ...SESSION, kind: 'admin' }));
    expect(readSession()).toBeNull();
  });

  test('clearing tells listeners the reason', () => {
    const listener = vi.fn();
    const stop = onSessionCleared(listener);
    saveSession(SESSION);

    clearSession('expired');
    expect(listener).toHaveBeenLastCalledWith('expired');
    saveSession(SESSION);
    clearSession();
    expect(listener).toHaveBeenLastCalledWith('signed-out');
    stop();
  });

  test('another tab signing out signs this tab out', () => {
    const listener = vi.fn();
    const stop = onSessionCleared(listener);

    window.dispatchEvent(new StorageEvent('storage', { key: SESSION_KEY, newValue: null }));
    expect(listener).toHaveBeenCalledWith('signed-out');

    listener.mockClear();
    window.dispatchEvent(new StorageEvent('storage', { key: 'something-else', newValue: null }));
    expect(listener).not.toHaveBeenCalled();
    stop();
  });
});
