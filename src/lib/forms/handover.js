import { z } from 'zod';
import { isApiError } from '@/lib/api/errors';

// Handing someone's open people over (HandoverFields): the form's rules, what
// it sends, and who can take them.

/** The form's values before anything is chosen. */
export const HANDOVER_DEFAULTS = Object.freeze({ handover: 'one', hand_people_to: '' });

/** One person must be chosen, unless they're shared. */
export const handoverSchema = z
  .object({ handover: z.enum(['one', 'share']), hand_people_to: z.string() })
  .refine((values) => values.handover === 'share' || values.hand_people_to !== '', {
    path: ['hand_people_to'],
    message: 'Choose who takes them over.',
  });

/** The API's body: `{ share_people: true }` or `{ hand_people_to }`. */
export const handoverBody = (values) =>
  values.handover === 'share' ? { share_people: true } : { hand_people_to: values.hand_people_to };

/**
 * Who can take people (ADR 0022): the Follow-up unit's active members, but
 * not the one leaving. `accounts` are active accounts as the accounts list gives them.
 * @param {{ id: string, name: string, in_follow_up?: boolean }[]} accounts
 * @param {string} leavingId
 */
export const handoverTakers = (accounts, leavingId) =>
  accounts.filter((account) => account.in_follow_up && account.id !== leavingId).map((account) => ({ value: account.id, label: account.name }));

/**
 * Puts the API's handover message on its field. False when the error is about
 * something else (show it on the form instead).
 * @param {unknown} error
 * @param {(name: string, error: { type: string, message: string }) => void} setError React Hook Form's
 */
export function applyHandoverError(error, setError) {
  const fieldErrors = isApiError(error) ? error.fieldErrors : {};
  const message = fieldErrors.hand_people_to?.[0] ?? fieldErrors.share_people?.[0];
  if (!message) return false;
  setError(fieldErrors.hand_people_to ? 'hand_people_to' : 'handover', { type: 'server', message });
  return true;
}
