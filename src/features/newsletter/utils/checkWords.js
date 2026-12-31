import { formatChurchDate, formatClock, formatCount } from '@/lib/format/format';
import { peopleCount } from './labels';

/** Under the check, how long it takes when it's more than today's room in the mailbox. */
function paceWords(people, { left_today: left, daily_limit: limit }) {
  if (people <= left) return '';
  const start = left === 0 ? 'Today’s limit is used up, so it starts within a day' : `About ${formatCount(left)} can go today`;
  return ` ${start}; the rest follow, ${formatCount(limit)} a day at most.`;
}

/**
 * What it asks before a newsletter goes: to whom, how many, when, and what
 * can't be undone. ConfirmDialog's words.
 * @param {{ form: object, to: string, people: number, mailbox: { left_today: number, daily_limit: number } }} check `to` names the groups
 */
export function checkWords({ form, to, people, mailbox }) {
  return form.when === 'later'
    ? {
        title: 'Schedule this newsletter?',
        message: `“${form.subject}” goes on ${formatChurchDate(form.send_date)} at ${formatClock(form.send_time)} to whoever is in ${to} then (${formatCount(people)} now). You can take it back to a draft until then.`,
        confirmLabel: 'Schedule',
      }
    : {
        title: `Send this to ${peopleCount(people)}?`,
        message: `“${form.subject}” goes now to ${to}, one email each, and can’t be called back.${paceWords(people, mailbox)}`,
        confirmLabel: `Send to ${peopleCount(people)}`,
      };
}
