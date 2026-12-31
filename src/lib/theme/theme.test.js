import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { mockColourScheme } from '@/test/matchMedia';
import { applyTheme, resolveTheme } from './theme';

const root = document.documentElement;

beforeEach(() => {
  const meta = document.createElement('meta');
  meta.name = 'theme-color';
  meta.content = '#e5e7eb';
  document.head.append(meta);
});

afterEach(() => {
  document.head.querySelector('meta[name="theme-color"]')?.remove();
  root.classList.remove('dark');
  root.style.colorScheme = '';
  vi.unstubAllGlobals();
});

describe('resolveTheme', () => {
  test.each([
    ['light', false, 'light'],
    ['light', true, 'light'],
    ['dark', false, 'dark'],
    ['system', false, 'light'],
    ['system', true, 'dark'],
  ])('%s with the OS dark=%s is %s', (choice, prefersDark, expected) => {
    expect(resolveTheme(choice, prefersDark)).toBe(expected);
  });
});

describe('applyTheme', () => {
  test('dark sets the class, the colour scheme and the browser colour', () => {
    applyTheme('dark');

    expect(root.classList.contains('dark')).toBe(true);
    expect(root.style.colorScheme).toBe('dark');
    expect(document.querySelector('meta[name="theme-color"]').content).toBe('#111318');
  });

  test('light removes them again', () => {
    applyTheme('dark');
    applyTheme('light');

    expect(root.classList.contains('dark')).toBe(false);
    expect(root.style.colorScheme).toBe('light');
    expect(document.querySelector('meta[name="theme-color"]').content).toBe('#e5e7eb');
  });
});

describe('public/theme-init.js (runs before the app, from index.html)', () => {
  const script = readFileSync(path.join(process.cwd(), 'public/theme-init.js'), 'utf8');
  const run = () => new Function(script)();

  test('applies a saved dark choice', () => {
    mockColourScheme(false);
    localStorage.setItem('gccc_followup.theme', 'dark');
    run();
    expect(root.classList.contains('dark')).toBe(true);
    expect(root.style.colorScheme).toBe('dark');
  });

  test('follows the OS when the choice is system', () => {
    mockColourScheme(true);
    localStorage.setItem('gccc_followup.theme', 'system');
    run();
    expect(root.classList.contains('dark')).toBe(true);
  });

  test('a saved light choice wins over a dark OS', () => {
    mockColourScheme(true);
    localStorage.setItem('gccc_followup.theme', 'light');
    run();
    expect(root.classList.contains('dark')).toBe(false);
    expect(root.style.colorScheme).toBe('light');
  });

  test('an unknown value or refused storage falls back to the OS, without throwing', () => {
    mockColourScheme(true);
    localStorage.setItem('gccc_followup.theme', 'purple');
    run();
    expect(root.classList.contains('dark')).toBe(true);

    root.classList.remove('dark');
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    expect(run).not.toThrow();
    expect(root.classList.contains('dark')).toBe(true);
  });
});
