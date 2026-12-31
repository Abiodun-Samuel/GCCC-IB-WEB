import { describe, expect, test } from 'vitest';
import {
  lastHeldOn,
  latestService,
  SERVICE_TIME_OPTIONS,
  serviceTimeOptionsWith,
  serviceWhen,
  weeklyWhen,
} from './services';

const weekly = (weekday, more = {}) => ({
  kind: 'weekly',
  weekday,
  held_on: null,
  starts_at: '08:00',
  ends_at: null,
  ...more,
});
const once = (heldOn, more = {}) => ({
  kind: 'one_off',
  weekday: null,
  held_on: heldOn,
  starts_at: '17:00',
  ends_at: null,
  ...more,
});

describe('weeklyWhen', () => {
  test('says when a weekly service is held, and that it’s online when it is', () => {
    expect(weeklyWhen({ weekday: 0, starts_at: '08:00', ends_at: null, mode: 'onsite' })).toBe('Sundays at 8:00 am');
    expect(weeklyWhen({ weekday: 5, starts_at: '17:30', ends_at: null, mode: 'online' })).toBe('Fridays at 5:30 pm, online');
  });
});

describe('serviceWhen', () => {
  test('a weekly service: its day and time on the 12-hour clock, with its end when it has one', () => {
    expect(serviceWhen(weekly(0))).toBe('Sundays at 8:00 am');
    expect(serviceWhen(weekly(2, { starts_at: '17:15', ends_at: '19:00' }))).toBe(
      'Tuesdays, 5:15 pm to 7:00 pm',
    );
  });

  test('a one-off: its date', () => {
    expect(serviceWhen(once('2026-12-20', { ends_at: '19:30' }))).toBe('Sun 20 Dec 2026, 5:00 pm to 7:30 pm');
    expect(serviceWhen(once('2026-12-24'))).toBe('Thu 24 Dec 2026 at 5:00 pm');
  });
});

describe('the times on offer', () => {
  test('every quarter of an hour, said the 12-hour way', () => {
    expect(SERVICE_TIME_OPTIONS).toHaveLength(96);
    expect(SERVICE_TIME_OPTIONS.slice(32, 35)).toEqual([
      { value: '08:00', label: '8:00 am' },
      { value: '08:15', label: '8:15 am' },
      { value: '08:30', label: '8:30 am' },
    ]);
    expect(SERVICE_TIME_OPTIONS.find((option) => option.value === '17:15').label).toBe('5:15 pm');
  });

  test('a service’s own time is added in order when it isn’t on the quarter hour', () => {
    expect(serviceTimeOptionsWith('17:15')).toBe(SERVICE_TIME_OPTIONS);
    const options = serviceTimeOptionsWith('17:20');
    expect(options).toHaveLength(97);
    expect(options.slice(69, 72).map((option) => option.label)).toEqual(['5:15 pm', '5:20 pm', '5:30 pm']);
  });
});

describe('lastHeldOn', () => {
  test('a weekly service: its latest day, today included', () => {
    // Monday 7 December 2026.
    expect(lastHeldOn(weekly(0), '2026-12-07')).toBe('2026-12-06');
    expect(lastHeldOn(weekly(1), '2026-12-07')).toBe('2026-12-07');
    expect(lastHeldOn(weekly(3), '2026-12-07')).toBe('2026-12-02');
  });

  test('a one-off: its date once it has come, else none', () => {
    expect(lastHeldOn(once('2026-12-04'), '2026-12-07')).toBe('2026-12-04');
    expect(lastHeldOn(once('2026-12-24'), '2026-12-07')).toBeNull();
  });
});

test('latestService is the one held most recently, the first listed on a tie, none with nothing held yet', () => {
  const sunday = { id: 'sun', ...weekly(0) };
  const friday = { id: 'fri', ...weekly(5) };
  const carol = { id: 'carol', ...once('2026-12-24') };
  // Saturday 5 December: Friday was yesterday.
  expect(latestService([sunday, friday], '2026-12-05')).toBe(friday);
  expect(latestService([sunday, { id: 'sun2', ...weekly(0) }], '2026-12-07')).toBe(sunday);
  expect(latestService([carol], '2026-12-07')).toBeNull();
});
