/**
 * A sermon's length (phase K): as a player's clock ("1:02:03", "45:10") for
 * the eye, and in words ("1 hour 2 minutes") for screen readers.
 */

const two = (value) => String(value).padStart(2, '0');

/**
 * @param {number | null | undefined} seconds
 * @returns {string | null} null when YouTube gave no length
 */
export function formatDuration(seconds) {
  if (seconds === null || seconds === undefined) return null;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  return hours > 0 ? `${hours}:${two(minutes)}:${two(rest)}` : `${minutes}:${two(rest)}`;
}

const unit = (count, one) => `${count} ${one}${count === 1 ? '' : 's'}`;

/**
 * @param {number | null | undefined} seconds
 * @returns {string | null}
 */
export function durationWords(seconds) {
  if (seconds === null || seconds === undefined) return null;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours === 0 && minutes === 0) return 'less than a minute';
  return [hours > 0 && unit(hours, 'hour'), minutes > 0 && unit(minutes, 'minute')].filter(Boolean).join(' ');
}
