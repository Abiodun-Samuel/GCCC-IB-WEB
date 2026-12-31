import { expect, test } from 'vitest';
import { byDay } from './days';

const at = (created_at) => ({ created_at });

test('groups them by the church’s day, not the browser’s or UTC’s', () => {
  const now = new Date('2026-12-17T09:00:00Z');
  // 11:30 pm UTC on the 16th is half past midnight on the 17th in Lagos.
  const rows = [at('2026-12-17T08:00:00Z'), at('2026-12-16T23:30:00Z'), at('2026-12-16T10:00:00Z'), at('2026-12-01T10:00:00Z')];

  expect(byDay(rows, 'Africa/Lagos', now).map(({ label, rows: those }) => [label, those.length])).toEqual([
    ['Today', 2],
    ['Yesterday', 1],
    ['Tue 1 Dec', 1],
  ]);
  expect(byDay([], 'Africa/Lagos', now)).toEqual([]);
});
