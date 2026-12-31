import { describe, expect, test, vi } from 'vitest';
import {
  THEME_CHOICES,
  getSidebarOpen,
  getThemeChoice,
  setSidebarOpen,
  setThemeChoice,
} from './preferences';

const refuseStorage = () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('denied');
  });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('denied');
  });
};

describe('theme choice', () => {
  test('offers light, dark and system', () => {
    expect(THEME_CHOICES).toEqual(['light', 'dark', 'system']);
  });

  test('is system until chosen, then remembers the choice', () => {
    expect(getThemeChoice()).toBe('system');
    setThemeChoice('dark');
    expect(getThemeChoice()).toBe('dark');
    expect(localStorage.getItem('gccc_followup.theme')).toBe('dark');
  });

  test('treats an unknown stored value as system', () => {
    localStorage.setItem('gccc_followup.theme', 'purple');
    expect(getThemeChoice()).toBe('system');
  });

  test('falls back to system, and never throws, when storage refuses', () => {
    refuseStorage();
    expect(getThemeChoice()).toBe('system');
    expect(() => setThemeChoice('dark')).not.toThrow();
  });
});

describe('sidebar open', () => {
  test('is open until closed, and remembers either way', () => {
    expect(getSidebarOpen()).toBe(true);
    setSidebarOpen(false);
    expect(getSidebarOpen()).toBe(false);
    expect(localStorage.getItem('gccc_followup.sidebar')).toBe('0');
    setSidebarOpen(true);
    expect(getSidebarOpen()).toBe(true);
  });

  test('stays open, and never throws, when storage refuses', () => {
    refuseStorage();
    expect(getSidebarOpen()).toBe(true);
    expect(() => setSidebarOpen(false)).not.toThrow();
  });
});
