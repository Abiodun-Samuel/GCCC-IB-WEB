import { ShieldCheck, UserRound, UsersRound } from 'lucide-react';
import { TIME_OPTIONS } from '@/features/messages';
import { errorMessage } from '@/lib/api/errorMessage';
import { isApiError } from '@/lib/api/errors';

/**
 * The page's groups, in order, as the API's `group` names them. `rows` is how
 * many notices each holds, so the loading page has the same shape.
 */
export const NOTICE_GROUPS = Object.freeze([
  {
    group: 'birthdays',
    title: 'Birthdays',
    description:
      'Who hears of the church’s birthdays. Whoever follows someone up is always told of their own.',
    rows: 2,
  },
  {
    group: 'follow_up',
    title: 'First timers and follow-up',
    description:
      'Who hears about first timers and the people being followed up, besides whoever follows each one up.',
    rows: 7,
  },
  {
    group: 'summaries',
    title: 'Monday summaries',
    description: 'Who gets the summaries each Monday, by email and in the bell.',
    rows: 2,
  },
  {
    group: 'accounts',
    title: 'Join requests',
    description: 'Who hears when someone asks to join.',
    rows: 1,
  },
  {
    group: 'forms',
    title: 'Website forms',
    description:
      'Who hears of each form, by email and in the bell. Whoever you choose can read every one of that kind and mark it done. Admins always can.',
    rows: 3,
  },
]);

/** The most recipients a notice can have (the API's limit). */
export const MOST_RECIPIENTS = 20;

/**
 * A recipient as a chip: its words and icon.
 * @param {{ kind: string, unit_name?: string | null, name?: string | null }} recipient
 */
export function recipientChip(recipient) {
  if (recipient.kind === 'admins') return { text: 'All admins', icon: ShieldCheck };
  if (recipient.kind === 'unit_leaders') return { text: `${recipient.unit_name} leaders`, icon: UsersRound };
  return { text: recipient.name, icon: UserRound };
}

/** A recipient's key in a list. */
export const recipientKey = (recipient) =>
  `${recipient.kind}:${recipient.unit_id ?? recipient.user_id ?? ''}`;

/** What went wrong saving, in words: a refused choice says which, anything else its own message. */
export const saveError = (error) => {
  if (isApiError(error) && error.status === 422)
    return Object.values(error.fieldErrors).flat()[0] ?? error.message;
  return errorMessage(error);
};

/** How many automatic messages the page lists (the API's), so the loading page has the same shape. */
export const AUTOMATION_ROWS = 3;

/** Whom someone is asked to send an automatic message to by WhatsApp (the API's by_hand), as the dialog offers it. */
export const BY_HAND_OPTIONS = Object.freeze([
  { value: 'off', label: 'Nobody' },
  { value: 'no_email', label: 'Only those not emailed' },
  { value: 'everyone', label: 'Everyone' },
]);

/** The same, as the page's list says it. */
const BY_HAND_WORDS = Object.freeze({
  off: 'Nobody asked by hand',
  no_email: 'By hand to those not emailed',
  everyone: 'By hand to everyone',
});

/** The hours the birthday greeting can go at: whole hours, "12:00 pm". */
export const HOUR_OPTIONS = Object.freeze(TIME_OPTIONS.filter((option) => option.value.endsWith(':00')));

/** "12:00 pm" for '12:00'. */
const hourLabel = (value) => HOUR_OPTIONS.find((option) => option.value === value)?.label ?? value;

/**
 * How an automatic message goes, in a few words: "Emailed at 12:00 pm", "By hand to everyone".
 * @param {{ email: boolean, by_hand: string, send_at: string | null }} automation
 * @returns {string[]}
 */
export const automationWords = ({ email, by_hand: byHand, send_at: sendAt }) => [
  email ? `Emailed${sendAt ? ` at ${hourLabel(sendAt)}` : ''}` : 'Not emailed',
  BY_HAND_WORDS[byHand] ?? byHand,
];
