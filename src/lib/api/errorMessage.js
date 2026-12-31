import { ApiError, NetworkError } from './errors';

/**
 * What to tell the person when a request fails. The API's messages are
 * written to be shown; anything unexpected gets a plain fallback, never the
 * raw error.
 * @param {unknown} error
 * @returns {string}
 */
export function errorMessage(error) {
  if (error instanceof NetworkError) return error.message;
  if (!(error instanceof ApiError)) return 'Something went wrong.';
  if (error.status === 429) return tooManyAttempts(error.retryAfter);
  return error.message;
}

/** @param {number | null} seconds from Retry-After */
function tooManyAttempts(seconds) {
  if (!seconds) return 'Too many attempts. Wait a few minutes, then try again.';
  const minutes = Math.ceil(seconds / 60);
  return `Too many attempts. Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`;
}
