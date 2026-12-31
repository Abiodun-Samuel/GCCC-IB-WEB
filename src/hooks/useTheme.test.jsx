import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { mockColourScheme } from '@/test/matchMedia';

const root = document.documentElement;

// The hook keeps one store per page; a fresh module per test starts it clean.
const loadHook = async () => (await import('./useTheme')).useTheme;

beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  root.classList.remove('dark');
  vi.unstubAllGlobals();
});

describe('useTheme', () => {
  test('starts on system, resolved from the OS', async () => {
    mockColourScheme(true);
    const useTheme = await loadHook();
    const { result } = renderHook(() => useTheme());

    expect(result.current.choice).toBe('system');
    expect(result.current.resolved).toBe('dark');
  });

  test('on system, follows the OS switching to dark while the app is open', async () => {
    const os = mockColourScheme(false);
    const useTheme = await loadHook();
    const { result } = renderHook(() => useTheme());
    expect(result.current.resolved).toBe('light');

    act(() => os.setPrefersDark(true));

    expect(result.current.resolved).toBe('dark');
    expect(root.classList.contains('dark')).toBe(true);
  });

  test('with light chosen, ignores the OS switching to dark', async () => {
    const os = mockColourScheme(false);
    localStorage.setItem('gccc_followup.theme', 'light');
    const useTheme = await loadHook();
    const { result } = renderHook(() => useTheme());

    act(() => os.setPrefersDark(true));

    expect(result.current.resolved).toBe('light');
    expect(root.classList.contains('dark')).toBe(false);
  });

  test('setChoice remembers the choice and applies it to every user of the hook', async () => {
    mockColourScheme(false);
    const useTheme = await loadHook();
    const first = renderHook(() => useTheme());
    const second = renderHook(() => useTheme());

    act(() => first.result.current.setChoice('dark'));

    expect(localStorage.getItem('gccc_followup.theme')).toBe('dark');
    expect(second.result.current).toMatchObject({ choice: 'dark', resolved: 'dark' });
    expect(root.classList.contains('dark')).toBe(true);
  });

  test('after nothing used it, the next user shows the OS’s current theme (it switched meanwhile)', async () => {
    const os = mockColourScheme(false);
    const useTheme = await loadHook();
    renderHook(() => useTheme()).unmount();

    os.setPrefersDark(true);
    const { result } = renderHook(() => useTheme());

    expect(result.current.resolved).toBe('dark');
    expect(root.classList.contains('dark')).toBe(true);
  });

  test('listens to the OS only while something uses the hook', async () => {
    const os = mockColourScheme(false);
    const useTheme = await loadHook();
    const { unmount } = renderHook(() => useTheme());
    expect(os.listenerCount()).toBe(1);

    unmount();
    expect(os.listenerCount()).toBe(0);
  });
});
