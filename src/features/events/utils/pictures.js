import { errorMessage } from '@/lib/api/errorMessage';
import { isApiError } from '@/lib/api/errors';
import { MAX_PICTURE_BYTES, PICTURE_TYPES } from '@/lib/files/pictures';

/** The most pictures an event takes (ADR 0041); the first is its cover. */
export const MAX_PICTURES = 6;

/**
 * Why a picture wasn't added, in the server's words for the picture when it gave them.
 * @param {unknown} error
 */
export const pictureError = (error) => (isApiError(error) ? (error.fieldErrors.image?.[0] ?? errorMessage(error)) : errorMessage(error));

/**
 * The device's check of a chosen picture before it's kept for upload (the
 * server checks its content again): null when it may go.
 * @param {File} file
 */
export function chosenPictureProblem(file) {
  if (!PICTURE_TYPES.includes(file.type)) return 'Choose a JPEG, PNG or WebP picture.';
  if (file.size > MAX_PICTURE_BYTES) return 'Choose a picture of 5 MB or less.';
  return null;
}

/**
 * What to say when a new event is saved but some of the pictures chosen for
 * it weren't added, each named with why.
 * @param {{ name: string, error: unknown }[]} failed
 */
export function notAddedMessage(failed) {
  if (failed.length === 1) return `The event is saved, but ${failed[0].name} wasn’t added: ${pictureError(failed[0].error)}`;
  const each = failed.map(({ name, error }) => `${name} (${pictureError(error).replace(/\.$/, '')})`).join(', ');
  return `The event is saved, but ${failed.length} pictures weren’t added: ${each}. Add them again here.`;
}
