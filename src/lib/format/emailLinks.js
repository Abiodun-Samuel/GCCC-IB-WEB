/**
 * A link that opens a new email to someone. The address is encoded, so one
 * holding a "?" or "&" can't add people or words of its own.
 * @param {string} email
 * @param {string} [subject]
 */
export const emailUrl = (email, subject = '') => {
  const to = encodeURIComponent(email).replace('%40', '@');
  return subject ? `mailto:${to}?subject=${encodeURIComponent(subject)}` : `mailto:${to}`;
};
