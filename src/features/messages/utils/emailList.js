import { formatCount, plural } from '@/lib/format/format';

// A list of emails while it's put together (ADR 0064): held on the page
// only, never in the browser's storage.

/** The most addresses in one list (the API's EmailFinds::MAX). */
export const LIST_MAX = 500;

/** Nothing on it yet. `found` is what the last addition brought; `error` is by field: text, file, list. */
export const EMPTY_LIST = Object.freeze({ entries: [], found: null, error: {} });

/**
 * Adds what the API found, each address once.
 * @param {typeof EMPTY_LIST} list
 * @param {{ from: 'text' | 'file', data: { emails: object[], problems: object[], problem_count: number, repeated: number } }} addition
 */
function added({ entries }, { from, data }) {
  const known = new Set(entries.map((entry) => entry.email));
  const fresh = data.emails.filter((entry) => !known.has(entry.email));
  const all = [...entries, ...fresh];
  if (all.length > LIST_MAX) {
    return {
      entries,
      found: null,
      error: { [from]: `Up to ${LIST_MAX} addresses at a time. With these the list would have ${formatCount(all.length)}.` },
    };
  }

  return {
    entries: all,
    found: {
      from,
      added: fresh.length,
      repeated: data.repeated + data.emails.length - fresh.length,
      problems: data.problems,
      problemCount: data.problem_count,
    },
    error: {},
  };
}

/** @param {typeof EMPTY_LIST} list */
export function emailListReducer(list, action) {
  switch (action.type) {
    case 'added':
      return added(list, action);
    case 'removed':
      return { ...list, entries: list.entries.filter((entry) => entry.email !== action.email), error: {} };
    case 'failed':
      return { ...list, error: action.error };
    case 'cleared':
      return EMPTY_LIST;
    default:
      throw new Error(`Unknown action: ${action.type}`);
  }
}

/** How many will get it, and how many won't for each reason, as an email to a group counts them. */
export function listCount(entries) {
  const leftOut = {};
  for (const { skip_reason: reason } of entries) {
    if (reason) leftOut[reason] = (leftOut[reason] ?? 0) + 1;
  }
  const missed = Object.values(leftOut).reduce((sum, count) => sum + count, 0);
  return { total: entries.length, will_get: entries.length - missed, left_out: leftOut };
}

/** What an addition brought, in a sentence or two: "3 added. 1 was on the list already." */
export function foundWords({ added: count, repeated }) {
  const already = repeated > 0 ? ` ${formatCount(repeated)} ${repeated === 1 ? 'was' : 'were'} on the list already.` : '';
  return `${count === 0 ? 'Nothing new to add.' : `${plural(count, 'address', 'addresses')} added.`}${already}`;
}

/** What wasn't an address, and where in a file: "ben.example.com (row 3), Funmi (row 9) and 4 more". */
export function problemWords({ from, problems, problemCount }) {
  const shown = problems.map(({ value, row }) => (from === 'file' ? `${value} (row ${row})` : value)).join(', ');
  const more = problemCount - problems.length;
  return more > 0 ? `${shown} and ${formatCount(more)} more` : shown;
}
