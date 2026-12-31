import { describe, expect, test } from 'vitest';
import { arrivalsChart, funnelChart, visitsChart } from './charts';

describe('arrivalsChart (phase O)', () => {
  test('a bar a week, named by its last day, with the busiest week in its summary', () => {
    const chart = arrivalsChart([
      { week_to: '2026-11-26', first_timers: 1 },
      { week_to: '2026-12-03', first_timers: 3 },
      { week_to: '2026-12-10', first_timers: 0 },
    ]);

    expect(chart.labels).toEqual(['Thu 26 Nov', 'Thu 3 Dec', 'Thu 10 Dec']);
    expect(chart.series).toEqual([{ label: 'First timers', values: [1, 3, 0] }]);
    expect(chart.summary).toBe('4 first timers added; the most, 3, in the week to Thu 3 Dec.');
  });

  test('weeks with nobody added have nothing to chart', () => {
    expect(arrivalsChart([{ week_to: '2026-12-10', first_timers: 0 }]).labels).toEqual([]);
  });
});

test('a journey nobody started has nothing to chart', () => {
  const funnel = ['not_contacted', 'contact_made'].map((status) => ({ status, count: 0 }));

  expect(funnelChart(funnel, 0, 0, (status) => status).labels).toEqual([]);
});

test('the journey’s stages are named in the church’s words (phase M)', () => {
  const funnel = [
    { status: 'not_contacted', count: 4 },
    { status: 'contact_made', count: 3 },
  ];
  const words = { not_contacted: 'Waiting', contact_made: 'Reached' };

  expect(funnelChart(funnel, 4, 1, (status) => words[status]).labels).toEqual(['Waiting', 'Reached']);
});

test('with no visits due there is nothing to chart', () => {
  expect(visitsChart({ due: 0, on_time: 0, late: 0, not_done: 0 }).labels).toEqual([]);
});
