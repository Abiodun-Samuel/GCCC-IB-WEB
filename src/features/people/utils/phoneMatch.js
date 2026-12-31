import { formatDay } from '@/lib/format/format';

/**
 * What a phone match says about someone already in the church (the phone
 * check and an upload's "Already in your church"): when they declined
 * follow-up (phase C), in the church's words for it (phase M), who added them
 * and when, or (phase B) since when they're a member.
 * @param {{ membership?: 'first_timer' | 'member', added_by: string | null, added_on: string, declined_on: string | null }} match
 * @param {{ stop: (key: string) => string }} words from useStatusWords
 * @returns {string}
 */
export function matchSentence(match, words) {
  if (match.declined_on) return `Marked “${words.stop('declined_follow_up')}” on ${formatDay(match.declined_on)}.`;
  if (match.membership === 'member') {
    return match.added_by
      ? `A member, added by ${match.added_by} on ${formatDay(match.added_on)}.`
      : `A member since ${formatDay(match.added_on)}.`;
  }
  const by = match.added_by ? `by ${match.added_by}` : 'through the first-timer form';
  return `Already added ${by} on ${formatDay(match.added_on)}.`;
}
