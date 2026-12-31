/**
 * Whether what someone typed matches a name they were asked to type, the way
 * a person would read it: capitals, accents and tone marks, the apostrophe's
 * style (’ or '), spacing at the ends, and how the letters are stored
 * (NFC or NFD) don't matter (round 3A).
 * @param {string} typed
 * @param {string} expected
 * @returns {boolean}
 */
export function matchesTyped(typed, expected) {
  const plain = (text) =>
    text
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .replace(/[‘’ʼ]/g, "'")
      .trim()
      .toLocaleLowerCase();

  return plain(typed) === plain(expected);
}
