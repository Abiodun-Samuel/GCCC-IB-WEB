import { describe, expect, test } from 'vitest';
import { TIME_OPTIONS, isOverdue, lastBookingDay, timeOptionsWith } from './bookings';

describe('lastBookingDay', () => {
  test('is a year from the church’s today, as the API allows', () => {
    // 23:30 on 31 Dec in Lagos is already 1 Jan in Auckland.
    const now = new Date('2026-12-31T22:30:00Z');
    expect(lastBookingDay('Africa/Lagos', now)).toBe('2027-12-31');
    expect(lastBookingDay('Pacific/Auckland', now)).toBe('2028-01-01');
  });
});

describe('isOverdue', () => {
  // 11:00 on Thu 10 Dec in Lagos; 23:00 on Thu 10 Dec in Auckland.
  const now = new Date('2026-12-10T10:00:00Z');

  test('a booking earlier today isn’t overdue: it goes by the church’s date, not the clock', () => {
    expect(isOverdue('2026-12-10T08:00:00Z', 'Africa/Lagos', now)).toBe(false);
  });

  test('a booking on an earlier church day is overdue', () => {
    // 23:30 on Wed 9 Dec in Lagos.
    expect(isOverdue('2026-12-09T22:30:00Z', 'Africa/Lagos', now)).toBe(true);
  });

  test('the church’s midnight decides, wherever the church is', () => {
    // Due 23:30 on the 10th in Auckland: not overdue at 23:00 there, overdue at 00:30 on the 11th.
    expect(isOverdue('2026-12-10T10:30:00Z', 'Pacific/Auckland', now)).toBe(false);
    expect(isOverdue('2026-12-10T10:30:00Z', 'Pacific/Auckland', new Date('2026-12-10T11:30:00Z'))).toBe(
      true,
    );
  });
});

describe('the times to choose (phase O)', () => {
  test('read on the 12-hour clock, a booking’s own odd time among them', () => {
    expect(TIME_OPTIONS[0]).toEqual({ value: '06:00', label: '6:00 am' });
    expect(TIME_OPTIONS.find((option) => option.value === '13:30').label).toBe('1:30 pm');
    expect(timeOptionsWith('14:05').find((option) => option.value === '14:05').label).toBe('2:05 pm');
  });
});
