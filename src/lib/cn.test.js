import { describe, expect, test } from 'vitest';
import { cn } from './cn';

describe('cn', () => {
  test('lets the later Tailwind class win', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4');
  });

  test('knows the theme’s text sizes: a size and a colour both stay, a later size wins', () => {
    expect(cn('text-ui', 'text-ink')).toBe('text-ui text-ink');
    expect(cn('text-caption text-ink-muted', 'text-ui')).toBe('text-ink-muted text-ui');
    expect(cn('text-title', 'text-stat')).toBe('text-stat');
    expect(cn('text-control', 'text-ink')).toBe('text-control text-ink');
    expect(cn('text-headline', 'text-ink')).toBe('text-headline text-ink');
    expect(cn('text-display', 'text-ink')).toBe('text-display text-ink');
  });

  test('knows the theme’s radii: a later one wins', () => {
    expect(cn('rounded-control', 'rounded-inner')).toBe('rounded-inner');
    expect(cn('rounded-inner', 'rounded-full')).toBe('rounded-full');
  });

  test('drops falsy values', () => {
    expect(cn('a', false, undefined, 'b')).toBe('a b');
  });
});
