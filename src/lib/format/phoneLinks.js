// The link that opens WhatsApp with the words already written in: a welcome
// (2E, ADR 0023) or any message by hand (round C2, spec 18.8). The app never
// sends these itself: the member sends it, then says so.

/**
 * Percent-encodes text for a link's query, leaving only RFC 3986's unreserved
 * characters as they are (encodeURIComponent leaves ! ' ( ) * too).
 */
const encode = (text) =>
  encodeURIComponent(text).replace(
    /[!'()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );

/**
 * A WhatsApp chat with the number, the text written in (or nothing, for a
 * voice or video note): wa.me takes the number's digits only, in
 * international form.
 * @param {string} phoneE164 like +2348031234567
 * @param {string} [text]
 */
export const whatsAppUrl = (phoneE164, text = '') => {
  const chat = `https://wa.me/${phoneE164.replace(/\D/g, '')}`;
  return text ? `${chat}?text=${encode(text)}` : chat;
};
