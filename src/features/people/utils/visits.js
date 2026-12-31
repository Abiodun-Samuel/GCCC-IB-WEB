import { addDays } from '@/lib/format/format';

// A first timer's visits (phase O), as the API's RecordVisit counts them:
// recorded by hand by whoever follows them up, a Follow-up leader or an admin.

/** The visit that makes someone a member. */
export const MEMBER_AT_VISIT = 5;

/** The visits a status stands for (RecordVisit::visitsIn). */
const VISITS_IN = Object.freeze({ second_timer: 2, third_timer: 3, fourth_timer: 4 });

/** How many times they've come: their count, or what their status says when that is more. */
export const visitsSoFar = (person) =>
  Math.max(person.visit_count ?? 0, VISITS_IN[person.journey_status] ?? 0);

/**
 * Whether the next visit recorded is their fifth, and so makes them a
 * member. Someone with no first visit yet gets their first.
 */
export const nextVisitMakesMember = (person) =>
  person.first_visit_on != null && Math.max(visitsSoFar(person), 1) + 1 >= MEMBER_AT_VISIT;

/** The first-timer form's day of visit, when it is their first and no visit recorded by hand is on it. */
export const formVisitOn = (person) =>
  person.first_visit_on && !(person.visits ?? []).some((visit) => visit.held_on === person.first_visit_on)
    ? person.first_visit_on
    : null;

/** The earliest day a visit can be recorded on: after the form's visit, which was their first. */
export const earliestNextVisit = (person) => {
  const formVisit = formVisitOn(person);
  return formVisit ? addDays(formVisit, 1) : undefined;
};
