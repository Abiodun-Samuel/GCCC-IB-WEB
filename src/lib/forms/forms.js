import { isApiError } from '../api/errors';

/**
 * Puts a 422's messages on the form's fields (React Hook Form's `setError`),
 * the first message per field, and focuses the first field with one. A
 * message on one item of a list ("user_ids.1") goes on the list's field.
 * @param {unknown} error what the request threw
 * @param {(name: string, error: { type: string, message: string }, options: { shouldFocus: boolean }) => void} setError
 * @param {readonly string[]} fields the form's field names, in screen order
 * @returns {boolean} whether any field got a message
 */
const ITEM = /^\d+$/;

/** The messages on the first item of a list field that has any ("user_ids.0"). */
const firstItemMessages = (fieldErrors, field) =>
  Object.entries(fieldErrors).find(
    ([key]) => key.startsWith(`${field}.`) && ITEM.test(key.slice(field.length + 1)),
  )?.[1];

export const applyServerErrors = (error, setError, fields) => {
  if (!isApiError(error)) return false;

  let applied = false;
  for (const field of fields) {
    const message = (error.fieldErrors[field] ?? firstItemMessages(error.fieldErrors, field))?.[0];
    if (typeof message !== 'string') continue;
    setError(field, { type: 'server', message }, { shouldFocus: !applied });
    applied = true;
  }
  return applied;
};
