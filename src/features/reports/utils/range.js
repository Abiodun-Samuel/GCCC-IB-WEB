import { addDays, todayIn } from '@/lib/format/format';

/** The longest range a report takes, in days (the API's). */
export const MOST_DAYS = 366;

/** A report's range to start with: the last 12 weeks, to the church's today. */
export function defaultRange(timeZone) {
  const to = todayIn(timeZone);
  return { from: addDays(to, -83), to };
}

/**
 * What's wrong with a range, in words, or null: the API refuses the same.
 * @param {string | null} from 'YYYY-MM-DD'
 * @param {string | null} to 'YYYY-MM-DD'
 */
export function rangeError(from, to) {
  if (!from || !to) return 'Choose a start and an end.';
  if (to < from) return 'Choose a day on or after the start.';
  const days = (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000;
  return days >= MOST_DAYS ? 'Choose at most a year.' : null;
}
