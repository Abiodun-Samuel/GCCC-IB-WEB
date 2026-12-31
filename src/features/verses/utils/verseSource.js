/**
 * Where a verse is from, as it's cited under the words: "Psalm 118:24 (KJV)".
 * @param {{ reference: string, translation: string }} verse
 * @returns {string}
 */
export const verseSource = ({ reference, translation }) => `${reference} (${translation})`;
