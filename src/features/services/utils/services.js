import { addDays, formatChurchDate, formatClock } from '@/lib/format/format';

// Words and choices for the church's services (phase D; phase O: onsite or
// online, an optional end, said on the 12-hour clock).

/** The days of the week, as the API counts them: 0 is Sunday. */
export const WEEKDAYS = Object.freeze([
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]);

export const WEEKDAY_OPTIONS = WEEKDAYS.map((label, index) => ({ value: String(index), label }));

export const SERVICE_KIND_OPTIONS = [
  { value: 'weekly', label: 'Every week' },
  { value: 'one_off', label: 'Once' },
];

export const SERVICE_MODE_OPTIONS = [
  { value: 'onsite', label: 'Onsite' },
  { value: 'online', label: 'Online' },
];

/** "Onsite" or "Online". */
export const modeLabel = (mode) => (mode === 'online' ? 'Online' : 'Onsite');

const pad = (number) => String(number).padStart(2, '0');

/** Every quarter of an hour of the day (a service can start at 5:15 pm, or be early prayer or a night vigil). */
export const SERVICE_TIME_OPTIONS = Array.from({ length: 96 }, (_, index) => {
  const value = `${pad(Math.floor(index / 4))}:${pad((index % 4) * 15)}`;
  return { value, label: formatClock(value) };
});

/**
 * The times to offer, with a service's own time added in order when it isn't
 * on the quarter hour (the API takes any minute).
 * @param {string | null} [time] 'HH:MM'
 */
export function serviceTimeOptionsWith(time) {
  if (!time || SERVICE_TIME_OPTIONS.some((option) => option.value === time)) return SERVICE_TIME_OPTIONS;
  return [...SERVICE_TIME_OPTIONS, { value: time, label: formatClock(time) }].sort((a, b) =>
    a.value.localeCompare(b.value),
  );
}

/**
 * When a service is held, in the church's time: "Sundays at 8:00 am",
 * "Tuesdays, 5:15 pm to 7:00 pm", or for a one-off "Sun 20 Dec 2026, 5:00 pm to 7:30 pm".
 * @param {{ kind: 'weekly' | 'one_off', weekday: number | null, held_on: string | null, starts_at: string, ends_at: string | null }} service
 */
export function serviceWhen(service) {
  const day = service.kind === 'weekly' ? `${WEEKDAYS[service.weekday]}s` : formatChurchDate(service.held_on);
  return service.ends_at
    ? `${day}, ${formatClock(service.starts_at)} to ${formatClock(service.ends_at)}`
    : `${day} at ${formatClock(service.starts_at)}`;
}

/**
 * When one of the public service times is held each week, and whether it's
 * online: "Fridays at 5:30 pm, online".
 * @param {{ weekday: number, starts_at: string, ends_at: string | null, mode: 'onsite' | 'online' }} service
 */
export const weeklyWhen = (service) => `${serviceWhen({ ...service, kind: 'weekly' })}${service.mode === 'online' ? ', online' : ''}`;

/** The day of the week of a church date, 0 for Sunday. */
const weekdayOf = (isoDate) => new Date(`${isoDate}T00:00:00Z`).getUTCDay();

/**
 * The last day a service was held, today included: a weekly service's latest
 * weekday, a one-off's own date once it's come; null for a one-off still ahead.
 * @param {{ kind: 'weekly' | 'one_off', weekday: number | null, held_on: string | null }} service
 * @param {string} today 'YYYY-MM-DD', the church's today
 * @returns {string | null}
 */
export function lastHeldOn(service, today) {
  if (service.kind === 'one_off') return service.held_on && service.held_on <= today ? service.held_on : null;
  return addDays(today, -((weekdayOf(today) - service.weekday + 7) % 7));
}

/**
 * The service held most recently (the first listed on a tie), where a form
 * for attendance or a visit starts; null when none has been held yet.
 * @template {{ kind: 'weekly' | 'one_off', weekday: number | null, held_on: string | null }} S
 * @param {S[]} services
 * @param {string} today
 * @returns {S | null}
 */
export function latestService(services, today) {
  return services.reduce((latest, service) => {
    const day = lastHeldOn(service, today);
    return day && (!latest || day > lastHeldOn(latest, today)) ? service : latest;
  }, null);
}
