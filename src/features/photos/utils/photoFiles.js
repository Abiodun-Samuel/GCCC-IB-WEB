/** The longest description the server takes. */
export const DESCRIPTION_MAX = 200;

/** What cameras, phones and apps call photos; none of it says what's in one. */
const CAMERA_WORDS = new Set(
  'img image dsc dscn dscf pxl mvimg whatsapp photo picture pic screenshot screen shot received fb dji gopr at am pm wa edited copy'.split(' '),
);

/** Whether a name has a word a person chose: letters only, two or more, and not a camera's. */
const saysSomething = (name) =>
  (name.match(/[\p{L}\p{N}]+/gu) ?? []).some((word) => /^\p{L}{2,}$/u.test(word) && !CAMERA_WORDS.has(word.toLowerCase()));

/**
 * A photo's description from its file's name (owner, 2026-12-28: the folders'
 * photos are named for what they show): without the number that keeps a
 * folder's order ("01 ", "12_", "(3) ") and the ending. Empty when the name
 * is a camera's own (IMG_2041), so the photo is marked as needing one.
 * @param {string} fileName
 */
export function descriptionFrom(fileName) {
  const name = fileName.replace(/\.[^.]*$/, '');
  if (!saysSomething(name)) return '';
  const words = name
    // Two digits or more, or one that's set apart: "2 friends" is about two friends.
    .replace(/^\s*(?:\(\d+\)|\d{2,}(?=[\s._-])|\d(?=[._-]))[\s._)-]*/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return (words.charAt(0).toUpperCase() + words.slice(1)).slice(0, DESCRIPTION_MAX).trim();
}

/**
 * Chosen files in the order a folder lists them (2 before 10): browsers hand them over in any order.
 * @template {{ name: string }} T
 * @param {Iterable<T>} files
 * @returns {T[]}
 */
export const inNameOrder = (files) =>
  [...files].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
