import { addDays, todayIn } from '@/lib/format/format';

// A first timer's journey on the web (phase C, spec 8): whether "I invited
// them back" can still lift it, and where their two-week visit stands.

/** Full days after the last service they came to by which a first timer has stopped coming; the API's Person::AWAY_DAYS. */
const AWAY_DAYS = 14;

/** The journey statuses "I invited them back" lifts; the API's MarkContacted moves only these. */
const BEFORE_INVITED_BACK = Object.freeze(['not_contacted', 'contact_made']);

/**
 * Whether recording a contact may say they were invited back: a first timer
 * not yet invited back (a member has no journey).
 * @param {{ membership: string, journey_status?: string | null }} person
 */
export const canBeInvitedBack = (person) =>
  person.membership === 'first_timer' && BEFORE_INVITED_BACK.includes(person.journey_status);

/**
 * Where their two-week visit stands: done (with when), overdue once its day
 * has passed in the church's time zone, due (by its day, today included), or
 * null when they have none (a member, someone stopped, no first visit yet).
 * @param {{ visit_due_on?: string | null, visit_done_at?: string | null }} person
 * @param {string} timeZone the church's IANA time zone
 * @returns {{ state: 'done' | 'overdue' | 'due', on: string } | null} `on` is the
 *   ISO moment it was done, or the 'YYYY-MM-DD' it's due by
 */
export function visitState(person, timeZone) {
  if (person.visit_done_at) return { state: 'done', on: person.visit_done_at };
  if (!person.visit_due_on) return null;
  return { state: person.visit_due_on < todayIn(timeZone) ? 'overdue' : 'due', on: person.visit_due_on };
}

/**
 * The day they last came to church, for a first timer who stopped coming:
 * once two full weeks have passed since, in the church's time zone (phase P).
 * Null for anyone else: a member, someone stopped, or who never came.
 * @param {{ membership: string, stop_status?: string | null, last_visit_on?: string | null }} person
 * @param {string} timeZone the church's IANA time zone
 * @returns {string | null} 'YYYY-MM-DD'
 */
export function awaySince(person, timeZone) {
  if (person.membership !== 'first_timer' || person.stop_status || !person.last_visit_on) return null;
  return person.last_visit_on < addDays(todayIn(timeZone), -AWAY_DAYS) ? person.last_visit_on : null;
}
