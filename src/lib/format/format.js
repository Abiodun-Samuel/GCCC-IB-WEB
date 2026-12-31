/**
 * A date and time in the church's time zone, e.g. "28 Nov 2026, 2:05 pm"
 * (the 12-hour clock, phase O).
 * @param {string | null | undefined} iso an ISO 8601 date-time from the API (UTC)
 * @param {string} timeZone IANA time zone, e.g. 'Africa/Lagos'
 * @returns {string} '' when there's no date
 */
export function formatDateTime(iso, timeZone) {
  if (!iso) return '';
  return `${formatDateIn(iso, timeZone)}, ${clockIn(iso, timeZone)}`;
}

const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/**
 * A calendar date (no time, no zone), e.g. "17 Nov 2026". Read as UTC so the
 * device's own time zone can never move it a day.
 * @param {string | null | undefined} isoDate 'YYYY-MM-DD'
 * @returns {string} '' when there's no date
 */
export function formatDay(isoDate) {
  if (!isoDate) return '';
  return DAY.format(new Date(`${isoDate}T00:00:00Z`));
}

const CHURCH_DAY = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

/**
 * A church date, short: "Sun 6 Dec" (phase D: a service's date). The date
 * is the church's own, so the device's time zone never moves it.
 * @param {string | null | undefined} isoDate 'YYYY-MM-DD'
 * @returns {string} '' when there's no date
 */
export const formatChurchDay = (isoDate) => (isoDate ? CHURCH_DAY.format(new Date(`${isoDate}T00:00:00Z`)).replace(',', '') : '');

/**
 * A church date with its year: "Sun 6 Dec 2026", for lists that run across
 * years (phase M: the days a verse is chosen for, the service counts).
 * @param {string | null | undefined} isoDate 'YYYY-MM-DD'
 * @returns {string} '' when there's no date
 */
export const formatChurchDate = (isoDate) => (isoDate ? `${formatChurchDay(isoDate)} ${isoDate.slice(0, 4)}` : '');

/**
 * A time of day on the 12-hour clock, as people say it: '17:15' is
 * "5:15 pm", '08:00' "8:00 am" (phase O: a service's times).
 * @param {string | null | undefined} time 'HH:MM', the church's time
 * @returns {string} '' when there's no time
 */
export function formatClock(time) {
  if (!time) return '';
  const [hours, minutes] = time.split(':').map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'am' : 'pm'}`;
}

/**
 * The date a moment fell on in a time zone, e.g. "17 Nov 2026" (no time).
 * @param {string | null | undefined} iso an ISO 8601 date-time from the API (UTC)
 * @param {string} timeZone IANA time zone, e.g. 'Africa/Lagos'
 * @returns {string} '' when there's no date
 */
export function formatDateIn(iso, timeZone) {
  if (!iso) return '';
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone }).format(new Date(iso));
}

/**
 * A moment's parts in a time zone ('en' names: "Sep", not en-GB's "Sept",
 * matching the API's sentences).
 * @param {string} iso
 * @param {string} timeZone
 * @param {Intl.DateTimeFormatOptions} options
 * @returns {Record<string, string>}
 */
function partsIn(iso, timeZone, options) {
  const parts = new Intl.DateTimeFormat('en', { timeZone, ...options }).formatToParts(new Date(iso));
  return Object.fromEntries(parts.map((part) => [part.type, part.value]));
}

/**
 * The church's weekday, day and month of a moment, e.g. "Thu 10 Dec" (a booking's day).
 * @param {string | null | undefined} iso an ISO 8601 date-time from the API (UTC)
 * @param {string} timeZone IANA time zone, e.g. 'Africa/Lagos'
 * @returns {string} '' when there's no date
 */
export function formatShortDay(iso, timeZone) {
  if (!iso) return '';
  const { weekday, day, month } = partsIn(iso, timeZone, { weekday: 'short', day: 'numeric', month: 'short' });
  return `${weekday} ${day} ${month}`;
}

/**
 * The church's weekday, day, month and year of a moment, e.g. "Sun 6 Dec 2026"
 * (a sermon's day, an event's registration day).
 * @param {string | null | undefined} iso an ISO 8601 date-time from the API (UTC)
 * @param {string} timeZone IANA time zone, e.g. 'Africa/Lagos'
 * @returns {string} '' when there's no date
 */
export function formatFullDay(iso, timeZone) {
  if (!iso) return '';
  const { weekday, day, month, year } = partsIn(iso, timeZone, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  return `${weekday} ${day} ${month} ${year}`;
}

/**
 * A moment's time of day in a time zone, on the 12-hour clock: "2:05 pm".
 * @param {string} iso
 * @param {string} timeZone
 */
export function clockIn(iso, timeZone) {
  const { hour, minute } = partsIn(iso, timeZone, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  return formatClock(`${hour}:${minute}`);
}

/**
 * As formatShortDay, with the time: "Thu 10 Dec, 11:30 am" (a booking's time).
 * @param {string | null | undefined} iso
 * @param {string} timeZone
 * @returns {string} '' when there's no date
 */
export function formatShortDateTime(iso, timeZone) {
  if (!iso) return '';
  return `${formatShortDay(iso, timeZone)}, ${clockIn(iso, timeZone)}`;
}

/**
 * The church's date and time of a moment, as a form holds them.
 * @param {string} iso
 * @param {string} timeZone
 * @returns {{ date: string, time: string }} e.g. { date: '2026-12-10', time: '11:30' }
 */
export function dateAndTimeIn(iso, timeZone) {
  const { year, month, day, hour, minute } = partsIn(iso, timeZone, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  return { date: `${year}-${month}-${day}`, time: `${hour}:${minute}` };
}

/**
 * Today's date in a time zone, as 'YYYY-MM-DD' (the church's "today"). Built
 * from the date's parts, so it doesn't depend on any locale's date pattern.
 * @param {string} timeZone IANA time zone, e.g. 'Africa/Lagos'
 * @param {Date} [now]
 * @returns {string}
 */
export function todayIn(timeZone, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const part = (type) => parts.find((p) => p.type === type).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

const DAY_MONTH = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });

/**
 * A birthday in words: "7 March", or "7 March 1994" with its year. Read in
 * 2000 (a leap year) when there's no year, so 29 February is a real day.
 * @param {{ day: number, month: number, year?: number | null }} birthday
 * @returns {string}
 */
export function formatBirthday({ day, month, year = null }) {
  const dayMonth = DAY_MONTH.format(new Date(Date.UTC(2000, month - 1, day)));
  return year ? `${dayMonth} ${year}` : dayMonth;
}

/**
 * A calendar date some days later (or earlier, with a negative count), in
 * UTC so no time zone or clock change can move it.
 * @param {string} isoDate 'YYYY-MM-DD'
 * @param {number} days
 * @returns {string} 'YYYY-MM-DD'
 */
export function addDays(isoDate, days) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * A month some months later (or earlier, with a negative count).
 * @param {string} yearMonth 'YYYY-MM'
 * @param {number} months
 * @returns {string} 'YYYY-MM'
 */
export function addMonths(yearMonth, months) {
  const [year, month] = yearMonth.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1 + months, 1)).toISOString().slice(0, 7);
}

const MONTH_YEAR = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/**
 * A month in words with its year: "December 2026".
 * @param {string} yearMonth 'YYYY-MM'
 */
export const formatMonth = (yearMonth) => MONTH_YEAR.format(new Date(`${yearMonth}-01T00:00:00Z`));

/**
 * The name to greet someone by: their first name as they gave it ("Mary Jane"),
 * or the first word of the full name for a record without one.
 * @param {{ name: string, first_name?: string | null }} person
 * @returns {string}
 */
export const firstNameOf = (person) => person.first_name || person.name.trim().split(' ')[0];

const COUNT = new Intl.NumberFormat('en-GB');

/**
 * A count with thousands grouped, e.g. "12,345".
 * @param {number} value
 * @returns {string}
 */
export const formatCount = (value) => COUNT.format(value);

/**
 * A count with its word, e.g. "1 invitation waiting", "1,234 invitations waiting".
 * @param {number} count
 * @param {string} one the word after 1
 * @param {string} many the word after any other count
 * @returns {string}
 */
export const plural = (count, one, many) => `${formatCount(count)} ${count === 1 ? one : many}`;

const RELATIVE = new Intl.RelativeTimeFormat('en-GB', { numeric: 'auto' });
const STEPS = [
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
];

/**
 * How long ago something happened, e.g. "5 minutes ago", "yesterday".
 * Under a minute reads "just now".
 * @param {string} iso an ISO 8601 date-time
 * @param {number} now the current time in milliseconds
 * @returns {string}
 */
export function formatRelativeTime(iso, now) {
  const seconds = Math.round((now - Date.parse(iso)) / 1000);
  if (seconds < 60) return 'just now';
  const [unit, size] = STEPS.find(([, step]) => seconds >= step);
  return RELATIVE.format(-Math.floor(seconds / size), unit);
}

/**
 * The part of the day for a greeting, by local time: before 12 morning,
 * before 18 afternoon, then evening.
 * @param {Date} date
 * @returns {'morning' | 'afternoon' | 'evening'}
 */
export function greetingFor(date) {
  const hour = date.getHours();
  if (hour < 12) return 'morning';
  return hour < 18 ? 'afternoon' : 'evening';
}

/**
 * A count for a badge (the bell's, the inbox's): "99+" past 99.
 * @param {number} count
 * @returns {string}
 */
export const badgeCount = (count) => (count > 99 ? '99+' : String(count));
