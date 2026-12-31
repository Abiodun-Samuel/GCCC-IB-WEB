import { describe, expect, test } from 'vitest';
import { cardTimes, churchDay, churchMoment, dateTile, eventTimeOptions, eventWhen, localNow, moveEnd, timingAt, whenInWords } from './eventTime';

const LAGOS = 'Africa/Lagos';

describe('eventWhen', () => {
  test('one evening, in the church’s time zone', () => {
    expect(eventWhen({ starts_at: '2026-12-20T17:00:00Z', ends_at: '2026-12-20T20:00:00Z', time_zone: LAGOS })).toEqual({
      day: 'Sun 20 Dec 2026',
      time: '6:00 pm to 9:00 pm',
      sameDay: true,
    });
  });

  test('across days, and across a new year', () => {
    expect(eventWhen({ starts_at: '2026-12-20T17:00:00Z', ends_at: '2026-12-22T20:00:00Z', time_zone: LAGOS }).day).toBe(
      'Sun 20 Dec – Tue 22 Dec 2026',
    );
    expect(eventWhen({ starts_at: '2026-12-31T21:00:00Z', ends_at: '2027-01-01T02:00:00Z', time_zone: LAGOS }).day).toBe(
      'Thu 31 Dec 2026 – Fri 1 Jan 2027',
    );
  });
});

describe('the rest', () => {
  test('a card’s date tile, a window’s day, and every half hour', () => {
    expect(dateTile({ starts_at: '2026-12-31T23:30:00Z', time_zone: LAGOS })).toEqual({ month: 'Jan', day: '1' });
    expect(churchDay('2026-12-18T22:59:59Z', LAGOS)).toBe('Fri 18 Dec 2026');
    expect(eventTimeOptions()).toHaveLength(48);
    expect(eventTimeOptions('18:15').map((option) => option.value)).toContain('18:15');
  });

  test('times read on the 12-hour clock: the editor’s choices and a moment (phase O)', () => {
    const options = eventTimeOptions('18:15');
    expect(options.find((option) => option.value === '00:00').label).toBe('12:00 am');
    expect(options.find((option) => option.value === '12:30').label).toBe('12:30 pm');
    expect(options.find((option) => option.value === '18:15').label).toBe('6:15 pm');
    expect(churchMoment('2026-12-20T17:00:00Z', LAGOS)).toBe('Sun 20 Dec 2026, 6:00 pm');
  });
});

// The event form (phase Q item 6): its times as written, in the church's time.
const SPAN = { starts_on: '2026-12-20', starts_time: '18:00', ends_on: '2026-12-20', ends_time: '21:00' };

describe('moveEnd', () => {
  test('keeps the length when the start moves', () => {
    expect(moveEnd(SPAN, { starts_on: '2026-12-20', starts_time: '19:30' })).toEqual({ ends_on: '2026-12-20', ends_time: '22:30' });
    expect(moveEnd(SPAN, { starts_on: '2026-12-27', starts_time: '18:00' })).toEqual({ ends_on: '2026-12-27', ends_time: '21:00' });
  });

  test('carries the end across midnight, months and years', () => {
    expect(moveEnd(SPAN, { starts_on: '2026-12-20', starts_time: '23:00' })).toEqual({ ends_on: '2026-12-21', ends_time: '02:00' });
    const twoDays = { starts_on: '2026-12-20', starts_time: '18:00', ends_on: '2026-12-22', ends_time: '12:00' };
    expect(moveEnd(twoDays, { starts_on: '2026-12-31', starts_time: '18:00' })).toEqual({ ends_on: '2027-01-02', ends_time: '12:00' });
  });

  test('leaves the end alone when there was no length to keep', () => {
    expect(moveEnd({ ...SPAN, ends_time: '17:00' }, { starts_on: '2026-12-20', starts_time: '19:00' })).toBeNull();
    expect(moveEnd({ ...SPAN, ends_on: '' }, { starts_on: '2026-12-20', starts_time: '19:00' })).toBeNull();
    expect(moveEnd(SPAN, { starts_on: '', starts_time: '19:00' })).toBeNull();
  });
});

describe('whenInWords', () => {
  test('one day: the day in full, then the times', () => {
    expect(whenInWords(SPAN)).toBe('Sunday 20 December 2026, 6:00 pm to 9:00 pm');
  });

  test('across days and years: each end with its day', () => {
    expect(whenInWords({ ...SPAN, ends_on: '2026-12-22', ends_time: '12:00' })).toBe('Sunday 20 December, 6:00 pm to Tuesday 22 December 2026, 12:00 pm');
    expect(whenInWords({ starts_on: '2026-12-31', starts_time: '22:00', ends_on: '2027-01-01', ends_time: '02:00' })).toBe(
      'Thursday 31 December 2026, 10:00 pm to Friday 1 January 2027, 2:00 am',
    );
  });

  test('nothing until it ends after it starts', () => {
    expect(whenInWords({ ...SPAN, ends_time: '18:00' })).toBe('');
    expect(whenInWords({ ...SPAN, starts_on: '' })).toBe('');
  });
});

describe('cardTimes and timingAt', () => {
  test('a card says the times as written: kept as UTC and read in UTC', () => {
    const times = cardTimes(SPAN);
    expect(times).toEqual({ starts_at: '2026-12-20T18:00:00Z', ends_at: '2026-12-20T21:00:00Z', time_zone: 'UTC' });
    expect(eventWhen(times)).toEqual({ day: 'Sun 20 Dec 2026', time: '6:00 pm to 9:00 pm', sameDay: true });
  });

  test('upcoming before it starts, on now until it ends, then past', () => {
    expect(timingAt(SPAN, '2026-12-20T17:59')).toBe('upcoming');
    expect(timingAt(SPAN, '2026-12-20T18:00')).toBe('ongoing');
    expect(timingAt(SPAN, '2026-12-20T21:00')).toBe('past');
  });

  test('now in a time zone, as the form writes it', () => {
    expect(localNow('Africa/Lagos', new Date('2026-12-20T17:30:00Z'))).toBe('2026-12-20T18:30');
    expect(localNow('Africa/Lagos', new Date('2026-12-31T23:30:00Z'))).toBe('2027-01-01T00:30');
  });
});
