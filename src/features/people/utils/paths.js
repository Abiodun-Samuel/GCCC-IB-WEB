// Where people's pages are (phase O): first timers under First timers,
// members under Members. A person's page is the same page under both, and
// moves to the right one when opened under the other.

export const FIRST_TIMERS_PATH = '/dashboard/first-timers';
export const MEMBERS_PATH = '/dashboard/members';

/** The list a person belongs to. @param {{ membership: 'first_timer' | 'member' }} person */
export const listPathOf = (person) => (person.membership === 'member' ? MEMBERS_PATH : FIRST_TIMERS_PATH);

/** A person's page. @param {{ id: string, membership: 'first_timer' | 'member' }} person */
export const personPath = (person) => `${listPathOf(person)}/${person.id}`;

/**
 * Whether `location` (a path with its query) is the list at `listPath`, as a
 * page's back link remembers it.
 * @param {string} listPath
 * @param {string | undefined} location
 */
export const isListOf = (listPath, location) =>
  typeof location === 'string' && (location === listPath || location.startsWith(`${listPath}?`));
