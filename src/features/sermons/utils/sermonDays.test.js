import { describe, expect, test } from 'vitest';
import { dayLabel, SERMON_DAYS } from './sermonDays';

describe('the sermons’ day groups (phase S)', () => {
  test('are Sunday, Tuesday and other days, in that order, named as the API names them', () => {
    expect(SERMON_DAYS).toEqual([
      { value: 'sunday', label: 'Sunday services' },
      { value: 'tuesday', label: 'Tuesday services' },
      { value: 'other', label: 'Other days' },
    ]);
    expect(Object.isFrozen(SERMON_DAYS)).toBe(true);
    expect(Object.isFrozen(SERMON_DAYS[0])).toBe(true);
  });

  test('names a day group by its value, and nothing it doesn’t know', () => {
    expect(dayLabel('tuesday')).toBe('Tuesday services');
    expect(dayLabel('other')).toBe('Other days');
    expect(dayLabel('friday')).toBe('');
    expect(dayLabel(undefined)).toBe('');
  });
});
