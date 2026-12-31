import { describe, expect, test } from 'vitest';
import { byDay, changeWords, inPersonOf, monthChart, monthLabel, trendChart } from './attendance';

test('inPersonOf adds men, women and children, empty ones as nothing', () => {
  expect(inPersonOf({ men: 120, women: 180, children: null, online: 230 })).toBe(300);
});

test('byDay keeps the days in order, each with its attendance', () => {
  const list = [
    { id: 'a', held_on: '2026-12-06' },
    { id: 'b', held_on: '2026-12-06' },
    { id: 'c', held_on: '2026-12-04' },
  ];
  expect(byDay(list)).toEqual([
    { day: '2026-12-06', list: [list[0], list[1]] },
    { day: '2026-12-04', list: [list[2]] },
  ]);
});

describe('changeWords', () => {
  test('up, down or the same against the weeks before; nothing to compare says so', () => {
    expect(changeWords(0.125, 12)).toBe('Up 13% on the 12 weeks before');
    expect(changeWords(-0.04, 4)).toBe('Down 4% on the 4 weeks before');
    expect(changeWords(0.001, 4)).toBe('The same as the 4 weeks before');
    expect(changeWords(null, 4)).toBe('Nothing to compare with yet');
  });
});

test('monthLabel names a month with its year', () => {
  expect(monthLabel('2026-12')).toBe('Dec 2026');
  expect(monthLabel('2027-01')).toBe('Jan 2027');
});

const row = (serviceId, service, heldOn, total) => ({
  service_id: serviceId,
  service,
  held_on: heldOn,
  total,
});

describe('trendChart', () => {
  test('a line per service, in the order they were made, so each keeps its colour; a day without it is a gap', () => {
    const chart = trendChart([
      row('01JSERVICE0000000000000002', 'Anniversary service', '2026-11-28', 900),
      row('01JSERVICE0000000000000001', 'Sunday service', '2026-11-29', 420),
    ]);

    expect(chart.labels).toEqual(['Sat 28 Nov', 'Sun 29 Nov']);
    expect(chart.series.map((one) => one.label)).toEqual(['Sunday service', 'Anniversary service']);
    expect(chart.series[0].values).toEqual([null, 420]);
    expect(chart.summary).toBe('Sunday service: 420 on Sun 29 Nov; Anniversary service: 900 on Sat 28 Nov.');
  });

  test('past four services, the rest share one line, “Other services”', () => {
    const chart = trendChart([
      row('S1', 'Sunday service', '2026-11-29', 40),
      row('S2', 'Tuesday service', '2026-12-01', 18),
      row('S3', 'Friday service', '2026-12-04', 12),
      row('S4', 'Anniversary service', '2026-12-05', 90),
      row('S5', 'Carol service', '2026-12-05', 60),
    ]);

    expect(chart.series.map((one) => one.label)).toEqual([
      'Sunday service',
      'Tuesday service',
      'Friday service',
      'Other services',
    ]);
    expect(chart.series[3].values).toEqual([null, null, null, 150]);
  });
});

test('monthChart: the average per service each month, rounded to whole people', () => {
  const chart = monthChart([
    { month: '2026-11', services: 1, total: 343, average: 343 },
    { month: '2026-12', services: 2, total: 757, average: 378.5 },
  ]);

  expect(chart.labels).toEqual(['Nov 2026', 'Dec 2026']);
  expect(chart.series).toEqual([{ label: 'Average per service', values: [343, 379] }]);
  expect(chart.summary).toBe('Average per service: 343 in Nov 2026, 379 in Dec 2026.');
});
