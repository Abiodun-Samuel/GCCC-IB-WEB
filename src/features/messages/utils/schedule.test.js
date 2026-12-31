import { describe, expect, test } from 'vitest';
import { TIME_OPTIONS, sendAt } from './schedule';

describe('TIME_OPTIONS', () => {
  test('every quarter hour of the day, on a 12-hour clock', () => {
    expect(TIME_OPTIONS).toHaveLength(96);
    expect(TIME_OPTIONS[0]).toEqual({ value: '00:00', label: '12:00 am' });
    expect(TIME_OPTIONS).toContainEqual({ value: '09:15', label: '9:15 am' });
    expect(TIME_OPTIONS).toContainEqual({ value: '12:00', label: '12:00 pm' });
    expect(TIME_OPTIONS.at(-1)).toEqual({ value: '23:45', label: '11:45 pm' });
  });
});

describe('sendAt', () => {
  test('is the date and time as the API takes them, in the church’s time', () => {
    expect(sendAt('2026-12-04', '18:30')).toBe('2026-12-04 18:30');
  });
});
