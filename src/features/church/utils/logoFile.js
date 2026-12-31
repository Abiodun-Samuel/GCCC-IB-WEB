// The logo rules the API applies (PNG, JPEG or WebP, up to 2 MB), checked in
// the browser first for quick feedback. The API checks the file's content too.

/** The image types a logo may be, for the file picker. */
export const LOGO_TYPES = Object.freeze(['image/png', 'image/jpeg', 'image/webp']);

const MAX_BYTES = 2 * 1024 * 1024;

/**
 * Why a chosen file can't be a logo, or null when it can.
 * @param {File} file
 * @returns {string | null}
 */
export const logoFileProblem = (file) =>
  LOGO_TYPES.includes(file.type) && file.size <= MAX_BYTES ? null : 'Choose a PNG, JPEG or WebP image up to 2 MB.';
