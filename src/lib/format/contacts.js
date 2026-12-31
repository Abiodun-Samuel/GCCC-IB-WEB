import { formatPhone } from './phone';

/**
 * How to reach the church, each a link, only those it has.
 * @param {{ contact_phone: string | null, contact_email: string | null, country_code: string }} church its public profile
 * @returns {{ kind: 'phone' | 'email', text: string, href: string }[]}
 */
export function churchContacts(church) {
  const contacts = [];
  if (church.contact_phone) {
    contacts.push({ kind: 'phone', text: formatPhone(church.contact_phone, church.country_code), href: `tel:${church.contact_phone}` });
  }
  if (church.contact_email) contacts.push({ kind: 'email', text: church.contact_email, href: `mailto:${church.contact_email}` });
  return contacts;
}
