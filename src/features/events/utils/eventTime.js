import { formatClock, formatFullDay } from '@/lib/format/format';

/**
 * An event's day and time in its church's time zone, wherever the reader is
 * (item 9: "start and end").
 */

const parts = (iso, timeZone) =>
  Object.fromEntries(
    new Intl.DateTimeFormat('en', {
      timeZone,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date(iso))
      .map((part) => [part.type, part.value]),
  );

/**
 * The words for when an event is: one day ("Sun 20 Dec 2026" and "6:00 pm to 9:00 pm"),
 * or across days ("Sun 20 Dec – Tue 22 Dec 2026" and "6:00 pm to 9:00 pm"), on
 * the 12-hour clock (phase O).
 * @param {{ starts_at: string, ends_at: string, time_zone: string }} event
 * @returns {{ day: string, time: string, sameDay: boolean }}
 */
export function eventWhen({ starts_at: startsAt, ends_at: endsAt, time_zone: timeZone }) {
  const start = parts(startsAt, timeZone);
  const end = parts(endsAt, timeZone);
  const sameDay = start.year === end.year && start.month === end.month && start.day === end.day;
  const startDay = `${start.weekday} ${start.day} ${start.month}`;
  const time = `${formatClock(`${start.hour}:${start.minute}`)} to ${formatClock(`${end.hour}:${end.minute}`)}`;
  if (sameDay) return { day: `${startDay} ${start.year}`, time, sameDay };
  const startYear = start.year === end.year ? '' : ` ${start.year}`;
  return { day: `${startDay}${startYear} – ${end.weekday} ${end.day} ${end.month} ${end.year}`, time, sameDay };
}

/**
 * The calendar tile on a card: the start's month and day ("Dec", "20").
 * @param {{ starts_at: string, time_zone: string }} event
 */
export function dateTile({ starts_at: startsAt, time_zone: timeZone }) {
  const { month, day } = parts(startsAt, timeZone);
  return { month, day };
}

/**
 * A moment as a day in the church's time zone, e.g. "Fri 18 Dec 2026" (a registration window's day).
 * @param {string | null} iso
 * @param {string} timeZone
 */
export const churchDay = formatFullDay;

/**
 * Every half hour of the day, for an event's start and end ("00:00" … "23:30",
 * read "12:00 am" … "11:30 pm"), and any other time already chosen.
 */
export function eventTimeOptions(chosen) {
  const options = Array.from({ length: 48 }, (_, index) => {
    const value = `${String(Math.floor(index / 2)).padStart(2, '0')}:${index % 2 === 0 ? '00' : '30'}`;
    return { value, label: formatClock(value) };
  });
  if (!chosen || options.some((option) => option.value === chosen)) return options;
  return [...options, { value: chosen, label: formatClock(chosen) }].sort((a, b) => a.value.localeCompare(b.value));
}

/**
 * A moment as a day and time in the church's time zone, e.g. "Sun 20 Dec 2026, 6:00 pm" (when registration closes).
 * @param {string | null} iso
 * @param {string} timeZone
 */
export function churchMoment(iso, timeZone) {
  if (!iso) return '';
  const { hour, minute } = parts(iso, timeZone);
  return `${churchDay(iso, timeZone)}, ${formatClock(`${hour}:${minute}`)}`;
}

// The event form's times (phase Q item 6) are wall-clock days and times in
// the church's time zone ('YYYY-MM-DD', 'HH:MM'). Read as UTC here, they
// count and print exactly as written, with no time zone or clock change in
// between.

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;
const asMoment = (day, time) => (DAY.test(day ?? '') && TIME.test(time ?? '') ? new Date(`${day}T${time}:00Z`) : null);

/**
 * A form's start and end as moments, when both are written and it ends after it starts.
 * @param {{ starts_on: string, starts_time: string, ends_on: string, ends_time: string }} values
 * @returns {{ start: Date, end: Date } | null}
 */
function spanOf(values) {
  const start = asMoment(values.starts_on, values.starts_time);
  const end = asMoment(values.ends_on, values.ends_time);
  return start && end && end > start ? { start, end } : null;
}

/**
 * Where the end goes when the start moves, so the event keeps its length;
 * null when there was no length to keep (a part missing, or it ended before it started).
 * @param {{ starts_on: string, starts_time: string, ends_on: string, ends_time: string }} before the form's values before the move
 * @param {{ starts_on: string, starts_time: string }} start the new start
 * @returns {{ ends_on: string, ends_time: string } | null}
 */
export function moveEnd(before, start) {
  const span = spanOf(before);
  const moved = asMoment(start.starts_on, start.starts_time);
  if (!span || !moved) return null;
  const end = new Date(moved.getTime() + (span.end - span.start)).toISOString();
  return { ends_on: end.slice(0, 10), ends_time: end.slice(11, 16) };
}

const LONG_DAY = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const longDay = (moment) => LONG_DAY.format(moment).replace(',', '');
const clockOf = (moment) => formatClock(moment.toISOString().slice(11, 16));

/**
 * When an event is, in full, under its date and time fields: "Sunday 20
 * December 2026, 6:00 pm to 9:00 pm", or with each end's day when it runs
 * across days. Nothing until it ends after it starts.
 * @param {{ starts_on: string, starts_time: string, ends_on: string, ends_time: string }} values
 */
export function whenInWords(values) {
  const span = spanOf(values);
  if (!span) return '';
  const { start, end } = span;
  const startYear = start.getUTCFullYear();
  const endYear = end.getUTCFullYear();
  if (values.starts_on === values.ends_on) return `${longDay(start)} ${startYear}, ${clockOf(start)} to ${clockOf(end)}`;
  const from = startYear === endYear ? longDay(start) : `${longDay(start)} ${startYear}`;
  return `${from}, ${clockOf(start)} to ${longDay(end)} ${endYear}, ${clockOf(end)}`;
}

/**
 * The form's times as an event card takes them, so the card says them as written.
 * @param {{ starts_on: string, starts_time: string, ends_on: string, ends_time: string }} values
 * @returns {{ starts_at: string, ends_at: string, time_zone: 'UTC' } | null} null until both are written
 */
export function cardTimes(values) {
  const start = asMoment(values.starts_on, values.starts_time);
  const end = asMoment(values.ends_on, values.ends_time);
  if (!start || !end) return null;
  const iso = (moment) => moment.toISOString().replace('.000Z', 'Z');
  return { starts_at: iso(start), ends_at: iso(end), time_zone: 'UTC' };
}

/**
 * Where the event would be in time at `now`: upcoming, on now (from its
 * start until its end), or past.
 * @param {{ starts_on: string, starts_time: string, ends_on: string, ends_time: string }} values
 * @param {string} now 'YYYY-MM-DDTHH:MM' in the church's time (localNow)
 * @returns {'upcoming' | 'ongoing' | 'past'}
 */
export function timingAt(values, now) {
  if (now < `${values.starts_on}T${values.starts_time}`) return 'upcoming';
  return now < `${values.ends_on}T${values.ends_time}` ? 'ongoing' : 'past';
}

/**
 * The day and time now in a time zone, as the form writes them: 'YYYY-MM-DDTHH:MM'.
 * @param {string} timeZone
 * @param {Date} [now]
 */
export function localNow(timeZone, now = new Date()) {
  const { year, month, day, hour, minute } = Object.fromEntries(
    new Intl.DateTimeFormat('en', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(now)
      .map((part) => [part.type, part.value]),
  );
  return `${year}-${month}-${day}T${hour}:${minute}`;
}
