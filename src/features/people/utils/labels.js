// The words people see for a person's journey, stop status and source (the
// API sends the lowercase codes). The status names are the spec's (phase C,
// spec 8), what a new church starts with; a church renames its own (phase M,
// see statuses.js).

/** Where a first timer is on their journey (phase C). Members have none. */
export const JOURNEY_LABELS = Object.freeze({
  not_contacted: 'Not contacted',
  contact_made: 'Contact made',
  invited_back: 'Invited back',
  second_timer: 'Second timer',
  third_timer: 'Third timer',
  fourth_timer: 'Fourth timer',
  fully_integrated: 'Fully integrated',
});

/** Why someone's follow-up is stopped, set by hand with a note (phase C). */
export const STOP_LABELS = Object.freeze({
  just_visiting: 'Just visiting',
  currently_travelling: 'Currently travelling',
  moved_away: 'Moved away',
  joined_another_church: 'Joined another church',
  declined_follow_up: 'Declined follow-up',
  not_reachable: 'Not reachable',
});

/** How a person came in (phase A): the form, or what someone adding or uploading them said. */
export const SOURCE_LABELS = Object.freeze({
  form: 'First-timer form',
  evangelism: 'Evangelism',
  outreach: 'Outreach',
  personal: 'Personal',
});

/** Who someone is in the church (phase B): a first timer being followed up, or a member. */
export const MEMBERSHIP_LABELS = Object.freeze({
  first_timer: 'First timer',
  member: 'Member',
});

/** @param {Record<string, string>} labels */
const toOptions = (labels) => Object.entries(labels).map(([value, label]) => ({ value, label }));

export const SOURCE_OPTIONS = toOptions(SOURCE_LABELS);
/** What someone adding or uploading people may answer: not the form (phase A). */
export const CHOSEN_SOURCE_OPTIONS = SOURCE_OPTIONS.filter((option) => option.value !== 'form');

/** Open people, or those whose follow-up is stopped (phase C): the API's `filter[status]`. */
export const STOPPED = 'stopped';
export const STATUSES = [
  { value: 'open', label: 'Being followed up' },
  { value: STOPPED, label: 'Follow-up stopped' },
];
