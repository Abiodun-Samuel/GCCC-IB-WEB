import { describe, expect, test } from 'vitest';
import { formatDuration, durationWords } from './sermonTime';

describe('a sermon’s length', () => {
  test('as a clock: minutes and seconds, with hours when it runs that long', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(59)).toBe('0:59');
    expect(formatDuration(2710)).toBe('45:10');
    expect(formatDuration(3600)).toBe('1:00:00');
    expect(formatDuration(3723)).toBe('1:02:03');
    expect(formatDuration(null)).toBeNull();
  });

  test('in words, for screen readers', () => {
    expect(durationWords(3723)).toBe('1 hour 2 minutes');
    expect(durationWords(2710)).toBe('45 minutes');
    expect(durationWords(59)).toBe('less than a minute');
    expect(durationWords(7200)).toBe('2 hours');
    expect(durationWords(null)).toBeNull();
  });
});
