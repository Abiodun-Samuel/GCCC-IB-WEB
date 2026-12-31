// Booked calls and visits (round 3A): their choices, their words, and the
// checks the API makes too (BookingFields, same messages).
import { parseDate } from '@internationalized/date';
import { House, Phone } from 'lucide-react';
import { dateAndTimeIn, formatClock, formatShortDateTime, todayIn } from '@/lib/format/format';
import { ACTIVITY_KIND_LABELS } from './activities';

/** Each booking kind's icon. */
export const BOOKING_KIND_ICONS = Object.freeze({ call: Phone, visit: House });

/**
 * Whether a booking is overdue: its day, in the church's time zone, is before
 * the church's today, as Home and the API count it (a call at 09:00 today is
 * still today's at 10:00).
 * @param {string} dueAt UTC ISO 8601
 * @param {string} timeZone
 * @param {Date} [now]
 */
export const isOverdue = (dueAt, timeZone, now = new Date()) =>
  dateAndTimeIn(dueAt, timeZone).date < todayIn(timeZone, now);

/** What can be booked: a call or a visit. */
export const BOOKING_KIND_OPTIONS = ['call', 'visit'].map((value) => ({
  value,
  label: ACTIVITY_KIND_LABELS[value],
}));

const FIRST_HOUR = 6;
const HALF_HOURS = 32;
const pad = (number) => String(number).padStart(2, '0');

/** Half-hours from 6:00 am to 9:30 pm, the hours people are called or visited. */
export const TIME_OPTIONS = Array.from({ length: HALF_HOURS }, (_, index) => {
  const value = `${pad(FIRST_HOUR + Math.floor(index / 2))}:${index % 2 === 0 ? '00' : '30'}`;
  return { value, label: formatClock(value) };
});

/**
 * The times to offer, with a booking's own time added in order when it isn't
 * on the half-hour (the API takes any minute).
 * @param {string} [time] 'HH:MM'
 */
export function timeOptionsWith(time) {
  if (!time || TIME_OPTIONS.some((option) => option.value === time)) return TIME_OPTIONS;
  return [...TIME_OPTIONS, { value: time, label: formatClock(time) }].sort((a, b) => a.value.localeCompare(b.value));
}

/**
 * The last day a booking may be on: a year from the church's today, as the
 * API allows.
 * @param {string} timeZone
 * @param {Date} [now]
 * @returns {string} 'YYYY-MM-DD'
 */
export const lastBookingDay = (timeZone, now = new Date()) =>
  parseDate(todayIn(timeZone, now)).add({ years: 1 }).toString();

/**
 * Whether someone may be booked for this person, as the API checks: they must
 * be able to open the person's page, so their member, whoever added them, or
 * someone who sees all people (Follow-up leaders and admins).
 * @param {{ id: string, sees_all_people?: boolean }} account
 * @param {{ assigned_to?: { id: string } | null, added_by?: { id: string } | null }} person
 */
export const mayBeBookedFor = (account, person) =>
  Boolean(account.sees_all_people) || [person.assigned_to?.id, person.added_by?.id].includes(account.id);

/** "call" or "visit", as a sentence says it. */
export const bookingKindWord = (kind) => (kind === 'visit' ? 'visit' : 'call');

const NAMES = new Intl.ListFormat('en-GB', { style: 'long', type: 'conjunction' });

/**
 * "Tunde Adebayo and Bisi Ade".
 * @param {{ name: string }[]} users
 */
export const namesOf = (users) => NAMES.format(users.map((user) => user.name));

/**
 * "The call booked for Thu 10 Dec, 11:30", in the church's time zone.
 * @param {{ kind: string, due_at: string }} booking
 * @param {string} timeZone
 */
export const bookingTitle = (booking, timeZone) =>
  `The ${bookingKindWord(booking.kind)} booked for ${formatShortDateTime(booking.due_at, timeZone)}`;

/**
 * A new booking's fields, empty but for who does it: the person's member, or
 * the booker when nobody has them (design, part 3).
 * @param {{ assigned_to?: { id: string } | null }} person
 * @param {string} meId
 */
export const emptyBooking = (person, meId) => ({
  kind: '',
  due_on: '',
  due_time: '',
  user_ids: [person.assigned_to?.id ?? meId],
});

/**
 * The booking fields' names as the API sends errors for them, under a prefix
 * ('' for a booking on its own, 'next.' for the next step sent with a record).
 * @param {string} [prefix]
 * @param {{ withKind?: boolean }} [options] `withKind: false` when moving (the kind stays)
 */
export const bookingFieldNames = (prefix = '', { withKind = true } = {}) =>
  [...(withKind ? ['kind'] : []), 'due_on', 'due_time', 'user_ids'].map((field) => `${prefix}${field}`);

/**
 * A zod superRefine step: each missing booking field gets the API's words.
 * Whether the time has passed is the API's to say (in the church's zone).
 * @param {{ kind?: string, due_on: string, due_time: string, user_ids: string[] }} values
 * @param {import('zod').RefinementCtx} context
 * @param {{ path?: string[], withKind?: boolean }} [options]
 */
export function checkBooking(values, context, { path = [], withKind = true } = {}) {
  const missing = (field, message) => context.addIssue({ code: 'custom', path: [...path, field], message });
  if (withKind && !values.kind) missing('kind', 'Choose a call or a visit.');
  if (!values.due_on) missing('due_on', 'Choose a day.');
  if (!values.due_time) missing('due_time', 'Choose a time.');
  if (values.user_ids.length === 0) missing('user_ids', 'Choose who will do it.');
}
