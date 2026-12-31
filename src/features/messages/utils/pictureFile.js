// The picture rules the API applies (UploadEmailImageRequest: JPEG, PNG, GIF
// or WebP, up to 5 MB), checked in the browser first for quick feedback. The
// API checks the file's content too.

/** The picture types an email may carry, for the file picker. */
export const PICTURE_TYPES = Object.freeze(['image/jpeg', 'image/png', 'image/gif', 'image/webp']);

const MAX_BYTES = 5 * 1024 * 1024;

export const PICTURE_FILE_PROBLEM = 'Choose a JPEG, PNG, GIF or WebP picture up to 5 MB.';

/**
 * Why a chosen file can't go in an email, or null when it can.
 * @param {File} file
 * @returns {string | null}
 */
export const pictureFileProblem = (file) => (PICTURE_TYPES.includes(file.type) && file.size <= MAX_BYTES ? null : PICTURE_FILE_PROBLEM);
