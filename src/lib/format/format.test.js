import { afterEach, describe, expect, test, vi } from 'vitest';
import {
  badgeCount,
  addDays,
  addMonths,
  formatMonth,
  dateAndTimeIn,
  formatBirthday,
  formatCount,
  formatDateIn,
  formatDateTime,
  formatChurchDate,
  formatClock,
  formatDay,
  formatRelativeTime,
  formatShortDateTime,
  formatFullDay,
  formatShortDay,
  greetingFor,
  plural,
  todayIn,
} from './format';

describe('formatDateTime', () => {
  test('shows the moment in the church’s time zone, on the 12-hour clock (phase O)', () => {
    expect(formatDateTime('2026-11-28T13:05:00Z', 'Africa/Lagos')).toBe('28 Nov 2026, 2:05 pm');
    expect(formatDateTime('2026-11-28T13:05:00Z', 'Europe/London')).toBe('28 Nov 2026, 1:05 pm');
    expect(formatDateTime('2026-11-28T23:30:00Z', 'Africa/Lagos')).toBe('29 Nov 2026, 12:30 am');
  });

  test('shows nothing for no date', () => {
    expect(formatDateTime(null, 'Africa/Lagos')).toBe('');
  });
});

describe('badgeCount', () => {
  test('caps a badge’s count at 99+', () => {
    expect(badgeCount(4)).toBe('4');
    expect(badgeCount(99)).toBe('99');
    expect(badgeCount(120)).toBe('99+');
  });
});

describe('formatCount', () => {
  test('plural picks the word and groups thousands', () => {
    expect(plural(1, 'invitation waiting', 'invitations waiting')).toBe('1 invitation waiting');
    expect(plural(1234, 'invitation waiting', 'invitations waiting')).toBe('1,234 invitations waiting');
  });

  test('groups thousands, as people read them', () => {
    expect(formatCount(12345)).toBe('12,345');
    expect(formatCount(0)).toBe('0');
  });
});

describe('formatRelativeTime', () => {
  const now = Date.parse('2026-12-01T12:00:00Z');
  const ago = (seconds) => new Date(now - seconds * 1000).toISOString();

  test.each([
    [30, 'just now'],
    [5 * 60, '5 minutes ago'],
    [3 * 3600, '3 hours ago'],
    [24 * 3600, 'yesterday'],
    [2 * 24 * 3600, '2 days ago'],
    [9 * 24 * 3600, '9 days ago'],
  ])('%i seconds ago reads "%s"', (seconds, expected) => {
    expect(formatRelativeTime(ago(seconds), now)).toBe(expected);
  });
});

describe('greetingFor', () => {
  test.each([
    [8, 'morning'],
    [11, 'morning'],
    [12, 'afternoon'],
    [17, 'afternoon'],
    [18, 'evening'],
    [23, 'evening'],
  ])('at %i:00 local time it is %s', (hour, expected) => {
    expect(greetingFor(new Date(2026, 11, 1, hour, 30))).toBe(expected);
  });
});

describe('formatDay', () => {
  test('shows a calendar date the UK way, whatever the device’s time zone', () => {
    expect(formatDay('2026-11-17')).toBe('17 Nov 2026');
    expect(formatDay('2026-01-01')).toBe('1 Jan 2026');
  });

  test('shows nothing for no date', () => {
    expect(formatDay(null)).toBe('');
  });
});

describe('todayIn', () => {
  test('is today’s date in that time zone, as YYYY-MM-DD', () => {
    const moment = new Date('2026-12-01T23:30:00Z');
    expect(todayIn('Africa/Lagos', moment)).toBe('2026-12-02');
    expect(todayIn('Europe/London', moment)).toBe('2026-12-01');
    expect(todayIn('America/Toronto', moment)).toBe('2026-12-01');
  });

  describe('whatever pattern the browser’s locale data gives', () => {
    afterEach(() => vi.restoreAllMocks());

    test('still reads YYYY-MM-DD from the date’s parts', () => {
      // `format` is a getter that returns the bound formatting function.
      vi.spyOn(Intl.DateTimeFormat.prototype, 'format', 'get').mockReturnValue(() => '12/02/2026');

      expect(todayIn('Africa/Lagos', new Date('2026-12-01T23:30:00Z'))).toBe('2026-12-02');
    });
  });
});

describe('formatDateIn', () => {
  test('is the date the moment fell on in that time zone', () => {
    expect(formatDateIn('2026-11-19T23:30:00Z', 'Africa/Lagos')).toBe('20 Nov 2026');
    expect(formatDateIn('2026-11-19T23:30:00Z', 'Europe/London')).toBe('19 Nov 2026');
    expect(formatDateIn(null, 'Africa/Lagos')).toBe('');
  });
});

describe('formatFullDay', () => {
  test('reads a moment as the church’s weekday, day, month and year, and nothing as nothing', () => {
    expect(formatFullDay('2026-12-06T09:00:00Z', 'Africa/Lagos')).toBe('Sun 6 Dec 2026');
    // 23:30 UTC on New Year’s Eve is already New Year’s Day in Lagos.
    expect(formatFullDay('2025-12-31T23:30:00Z', 'Africa/Lagos')).toBe('Thu 1 Jan 2026');
    expect(formatFullDay(null, 'Africa/Lagos')).toBe('');
  });
});

describe('formatShortDay and formatShortDateTime', () => {
  test('read a moment as the church’s weekday, day and month, with the time on the 12-hour clock (phase O)', () => {
    expect(formatShortDay('2026-12-10T10:30:00Z', 'Africa/Lagos')).toBe('Thu 10 Dec');
    expect(formatShortDateTime('2026-12-10T10:30:00Z', 'Africa/Lagos')).toBe('Thu 10 Dec, 11:30 am');
    expect(formatShortDateTime('2026-12-10T23:30:00Z', 'Africa/Lagos')).toBe('Fri 11 Dec, 12:30 am');
    expect(formatShortDateTime('2026-09-03T08:05:00Z', 'Africa/Lagos')).toBe('Thu 3 Sep, 9:05 am');
  });

  test('show nothing for no date', () => {
    expect(formatShortDay(null, 'Africa/Lagos')).toBe('');
    expect(formatShortDateTime(undefined, 'Africa/Lagos')).toBe('');
  });
});

describe('dateAndTimeIn', () => {
  test('is the church’s date and time of a moment, for a form', () => {
    expect(dateAndTimeIn('2026-12-10T23:30:00Z', 'Africa/Lagos')).toEqual({ date: '2026-12-11', time: '00:30' });
  });
});

describe('addMonths and formatMonth (a month as YYYY-MM)', () => {
  test('moves a month across years, both ways', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2027-01', -1)).toBe('2026-12');
    expect(addMonths('2026-03', 0)).toBe('2026-03');
    expect(addMonths('2026-03', -15)).toBe('2024-12');
  });

  test('names a month with its year', () => {
    expect(formatMonth('2026-12')).toBe('December 2026');
    expect(formatMonth('2027-02')).toBe('February 2027');
  });
});

describe('addDays', () => {
  test('moves a calendar date across months and years', () => {
    expect(addDays('2026-12-03', 1)).toBe('2026-12-04');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-12-03', 90)).toBe('2027-03-03');
  });
});

describe('formatBirthday', () => {
  test('a day and month, with the year when there is one', () => {
    expect(formatBirthday({ day: 7, month: 3, year: null })).toBe('7 March');
    expect(formatBirthday({ day: 29, month: 2 })).toBe('29 February');
    expect(formatBirthday({ day: 7, month: 3, year: 1994 })).toBe('7 March 1994');
  });
});

describe('formatChurchDate', () => {
  test('a church date with its weekday and year, whatever the device’s time zone', () => {
    expect(formatChurchDate('2026-12-06')).toBe('Sun 6 Dec 2026');
    expect(formatChurchDate('2027-01-01')).toBe('Fri 1 Jan 2027');
    expect(formatChurchDate(null)).toBe('');
  });
});

describe('formatClock', () => {
  test('a time of day on the 12-hour clock, as people say it (phase O)', () => {
    expect(formatClock('08:00')).toBe('8:00 am');
    expect(formatClock('17:15')).toBe('5:15 pm');
    expect(formatClock('12:00')).toBe('12:00 pm');
    expect(formatClock('00:30')).toBe('12:30 am');
    expect(formatClock('23:45')).toBe('11:45 pm');
    expect(formatClock(null)).toBe('');
  });
});
