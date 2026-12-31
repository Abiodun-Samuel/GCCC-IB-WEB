import { describe, expect, test } from 'vitest';
import { whatsAppUrl } from './phoneLinks';

const PHONE = '+2348031234567';

describe('WhatsApp’s link (2E, ADR 0023)', () => {
  test('opens a chat with the number’s digits and the words written in', () => {
    expect(whatsAppUrl(PHONE, 'Dear Ada')).toBe('https://wa.me/2348031234567?text=Dear%20Ada');
    expect(whatsAppUrl(PHONE)).toBe('https://wa.me/2348031234567');
  });

  test('encodes the words', () => {
    const text =
      'Dear Ada & co?\n\nInstagram: https://instagram.com/gccc?a=1&b=2#top\nGod bless 🙏 (it’s *true*)!';

    const whatsApp = whatsAppUrl(PHONE, text);
    expect(new URL(whatsApp).searchParams.get('text')).toBe(text);
    expect(whatsApp.split('?')).toHaveLength(2);
    // Unreserved characters and percent-encoded UTF-8 only (RFC 3986).
    expect(whatsApp.split('?text=')[1]).toMatch(/^[A-Za-z0-9\-._~%]*$/);
  });
});
