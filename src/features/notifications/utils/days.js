import { addDays, dateAndTimeIn, formatShortDay, todayIn } from '@/lib/format/format';

/**
 * Notifications in the order given, under the church's day each came:
 * "Today", "Yesterday", then "Mon 14 Dec".
 * @param {{ created_at: string }[]} rows newest first
 * @param {string} timeZone IANA time zone, e.g. 'Africa/Lagos'
 * @param {Date} [now]
 * @returns {{ date: string, label: string, rows: object[] }[]}
 */
export function byDay(rows, timeZone, now = new Date()) {
  const today = todayIn(timeZone, now);
  const yesterday = addDays(today, -1);
  const days = [];
  for (const row of rows) {
    const { date } = dateAndTimeIn(row.created_at, timeZone);
    if (days.at(-1)?.date !== date) {
      const label = date === today ? 'Today' : date === yesterday ? 'Yesterday' : formatShortDay(row.created_at, timeZone);
      days.push({ date, label, rows: [] });
    }
    days.at(-1).rows.push(row);
  }
  return days;
}
