import { WITHOUT_SIGN_IN, previewValues, subjectHint } from '@/features/messages';
import { ALL, withAll } from '@/hooks/useListParams';

/** Why no birthday email goes, as the Birthdays list says it after "None: " (Birthday's why). */
export const WHY_NONE = Object.freeze({
  no_email: 'no email address',
  emails_stopped: 'they stopped the church’s emails',
  declined_follow_up: 'they declined follow-up',
  bad_address: 'their email address doesn’t work',
  follow_up_stopped: 'follow-up stopped',
  greeting_off: 'the general greeting is off',
  not_sent: 'their personal email wasn’t sent',
  no_birthday: 'no birthday on their page',
});

/**
 * Whether a personal email written for them would go: only the general
 * greeting being off stops the general one and not a personal one.
 * @param {{ why: string | null }} row
 */
export const personalWouldGo = (row) => row.why === null || row.why === 'greeting_off';

/**
 * The personal email a row can show and act on: this birthday's, or the one
 * waiting for their next (ADR 0061). Only the last one written is kept, so
 * never both.
 * @param {{ personal: object | null, next_personal: object | null }} row
 */
export const personalOf = (row) => row.personal ?? row.next_personal;

/** The days the list can show besides a month: the API's `when`, and how a sentence says them. */
export const DAYS = Object.freeze({
  today: { label: 'Today', words: 'today' },
  next_7_days: { label: 'Next 7 days', words: 'in the next 7 days' },
  next_30_days: { label: 'Next 30 days', words: 'in the next 30 days' },
});
export const DAYS_FILTER = withAll(
  'A month',
  Object.entries(DAYS).map(([value, { label }]) => ({ value, label })),
);

/** Whose birthdays: the API's `filter[membership]`. */
export const MEMBERSHIP_FILTER = withAll('Everyone', [
  { value: 'first_timer', label: 'First timers' },
  { value: 'member', label: 'Members' },
]);

/** The email a birthday gets: the API's `filter[email]`. */
export const EMAIL_FILTER = withAll('Any', [
  { value: 'personal_waiting', label: 'Personal, waiting' },
  { value: 'personal_sent', label: 'Personal, sent' },
  { value: 'general', label: 'General' },
  { value: 'none', label: 'None' },
]);

/** How a personal email stands (the API's `filter[state]`), its badge, and the list of them with none in it. */
export const EMAIL_STATES = Object.freeze({
  waiting: {
    label: 'Waiting',
    tone: 'brand',
    emptyTitle: 'No personal emails waiting',
    emptyWords: 'Write one from a birthday’s Actions, or on the person’s page. It waits here until their birthday.',
  },
  sent: {
    label: 'Sent',
    tone: 'success',
    emptyTitle: 'No personal emails sent yet',
    emptyWords: 'Each one moves here once it goes on their birthday.',
  },
  not_sent: {
    label: 'Not sent',
    tone: 'warning',
    emptyTitle: 'Every personal email went',
    emptyWords: 'One whose day passes without it, or whose birthday is taken off their page, shows here.',
  },
});

/**
 * A filter's value from the address, when it's one of its choices.
 * @param {{ value: string }[]} choices
 * @param {string} asked
 */
export const choiceOr = (choices, asked, fallback = ALL) => (choices.some((choice) => choice.value === asked) ? asked : fallback);

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * The month a page is on: the address's, when it reads as one, else this month.
 * @param {string | null} asked the address's `month`
 * @param {string} thisMonth 'YYYY-MM'
 */
export const monthOrThis = (asked, thisMonth) => (asked && MONTH.test(asked) ? asked : thisMonth);

/**
 * The placeholders a birthday email offers. The app sends it, not the
 * writer, so "Your first name" isn't offered (it would be the church's
 * name), nor the sign-in details.
 */
export const BIRTHDAY_PLACEHOLDERS = Object.freeze(WITHOUT_SIGN_IN.filter((placeholder) => placeholder.value !== '{sender_first_name}'));
export const BIRTHDAY_SUBJECT_HINT = subjectHint(BIRTHDAY_PLACEHOLDERS);

/**
 * What a birthday email fills in for someone, as the server will: the app
 * sends it, so the church's name signs it.
 * @param {Record<string, string | null>} church
 * @param {{ name: string, first_name?: string | null }} person
 */
export const birthdayValues = (church, person) =>
  previewValues({ church, sender: { name: church.name, first_name: church.name }, recipient: person });

/** Where a person's own birthday email is written. @param {{ id: string }} person */
export const birthdayEmailPath = (person) => `/dashboard/birthdays/${person.id}`;
