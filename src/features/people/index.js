// What other features may use from people (react.md: cross-feature imports
// go through a feature's index).
export { useAssignees, usePeople, usePerson } from './api/usePeople';
// Who follows them up, as a list's filter: Birthdays has it too (ADR 0059).
export { AssignedToFilter } from './components/AssignedToFilter';
// The church's follow-up statuses and its words for them (phase M), for every feature that names a stage or reason.
export { FOLLOW_UP_STATUSES_KEY, useFollowUpStatuses, useStatusWords } from './api/useFollowUpStatuses';
// Bookings' words and icons, for Home's Today list and the Bookings page (round 3A).
export { ACTIVITY_KIND_LABELS } from './utils/activities';
export { BOOKING_KIND_ICONS, bookingKindWord, namesOf } from './utils/bookings';
// Who someone is in the church, for a first timer's or member's Home (phase B), and
// how people came in, for reports and charts. Stages and stop reasons are the
// church's own (phase M): name them with useStatusWords.
export { MEMBERSHIP_LABELS, SOURCE_LABELS, SOURCE_OPTIONS } from './utils/labels';
// Where a person's page is (phase O): under First timers or Members.
export { FIRST_TIMERS_PATH, MEMBERS_PATH, personPath } from './utils/paths';
