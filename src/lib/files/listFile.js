/** Lists of people or email addresses, as the API takes them (StoreUploadRequest, CheckEmailListRequest). */
const TYPES = Object.freeze({
  xlsx: ['.xlsx', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  csv: ['.csv', 'text/csv'],
  txt: ['.txt', 'text/plain'],
});
const MAX_BYTES = 5 * 1024 * 1024;

/** A spreadsheet: what a people upload takes. */
export const SHEET = Object.freeze(['xlsx', 'csv']);
/** A spreadsheet or plain text: what a list of email addresses comes in. */
export const SHEET_OR_TEXT = Object.freeze(['xlsx', 'csv', 'txt']);

/**
 * What the file picker offers.
 * @param {readonly string[]} extensions
 */
export const acceptOf = (extensions) => extensions.flatMap((extension) => TYPES[extension]);

/** "an .xlsx or .csv", "an .xlsx, .csv or .txt". */
const named = (extensions) => `an ${extensions.slice(0, -1).map((each) => `.${each}`).join(', ')} or .${extensions.at(-1)}`;

/**
 * Why a file can't go (checked before sending; the API checks again), or null.
 * @param {File} file
 * @param {readonly string[]} extensions
 */
export function listFileProblem(file, extensions) {
  const extension = file.name.split('.').at(-1).toLowerCase();
  if (!extensions.includes(extension)) return `Choose ${named(extensions)} file.`;
  if (file.size > MAX_BYTES) return 'The file is bigger than 5 MB.';
  return null;
}
