import { Mail, Phone } from 'lucide-react';
import { addressLines } from './address';
import { churchContacts } from './contacts';
import { formatPhone } from './phone';
import { whatsAppUrl } from './phoneLinks';

const KINDS = { phone: { icon: Phone, label: 'Phone' }, email: { icon: Mail, label: 'Email' } };

/**
 * Where the church is and how to reach it, from its details (round C2): the
 * address and a map of it, directions, its phone and email, its WhatsApp, and
 * its social links. `address` starts with the church's name, as maps want it;
 * `street` is the address alone. Empty until its details are there; each part shows only
 * with a value. For the website's footer and its contact details (ADR 0066).
 * @param {object | null} church the church's public profile, once it's loaded
 */
export function churchFacts(church) {
  if (!church) return { address: '', street: '', mapEmbedUrl: null, mapUrl: null, directionsUrl: null, contacts: [], whatsApp: null, socials: [] };
  const street = addressLines(church).join(', ');
  const address = [church.name, street].filter(Boolean).join(', ');
  const contacts = churchContacts(church).map((contact) => ({ kind: contact.kind, ...KINDS[contact.kind], value: contact.text, link: contact.href }));
  return {
    address,
    street,
    // Always mapped (owner, 2026-12-11): by its name and address, or its name alone.
    mapEmbedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(address)}&z=17&hl=en&output=embed`,
    mapUrl: church.map_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
    directionsUrl: church.map_url || `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`,
    contacts,
    whatsApp: church.whatsapp_phone
      ? { value: formatPhone(church.whatsapp_phone, church.country_code), link: whatsAppUrl(church.whatsapp_phone) }
      : null,
    socials: (church.socials ?? []).map((social) => ({ network: social.network, href: social.url, label: social.label })),
  };
}
