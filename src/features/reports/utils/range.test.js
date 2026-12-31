import { describe, expect, test } from 'vitest';
import { rangeError } from './range';

describe('rangeError', () => {
  test('takes a range of exactly a year, and refuses a day more (as the API does)', () => {
    expect(rangeError('2025-12-10', '2026-12-10')).toBeNull();
    expect(rangeError('2025-12-09', '2026-12-10')).toBe('Choose at most a year.');
  });

  test('asks for both days, the end on or after the start', () => {
    expect(rangeError(null, '2026-12-10')).toBe('Choose a start and an end.');
    expect(rangeError('2026-12-10', '2026-12-09')).toBe('Choose a day on or after the start.');
    expect(rangeError('2026-12-10', '2026-12-10')).toBeNull();
  });
});
