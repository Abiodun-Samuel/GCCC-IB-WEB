import { clockIn, dateAndTimeIn, formatShortDateTime, todayIn } from '@/lib/format/format';

/**
 * A moment in the church's time, as short as it can be: "10:42 am" today,
 * "Tue 22 Dec, 1:00 am" on another day.
 * @param {string} iso
 * @param {string} timeZone
 */
export const shortMoment = (iso, timeZone) =>
  dateAndTimeIn(iso, timeZone).date === todayIn(timeZone) ? clockIn(iso, timeZone) : formatShortDateTime(iso, timeZone);

/**
 * How long a run took: "1.5 s", "42 s", "3 min".
 * @param {number} seconds
 */
export const formatSeconds = (seconds) =>
  seconds < 60 ? `${Number(seconds.toFixed(seconds < 10 ? 1 : 0))} s` : `${Math.round(seconds / 60)} min`;
