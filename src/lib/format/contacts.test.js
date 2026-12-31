import { describe, expect, test } from 'vitest';
import { churchContacts } from './contacts';

describe('churchContacts', () => {
  test('the church’s phone and email as links, only those it has', () => {
    expect(churchContacts({ contact_phone: '+2348031234567', contact_email: 'hello@example.org', country_code: 'NG' })).toEqual([
      { kind: 'phone', text: '0803 123 4567', href: 'tel:+2348031234567' },
      { kind: 'email', text: 'hello@example.org', href: 'mailto:hello@example.org' },
    ]);
    expect(churchContacts({ contact_phone: null, contact_email: 'hello@example.org', country_code: 'NG' })).toHaveLength(1);
    expect(churchContacts({ contact_phone: null, contact_email: null, country_code: 'NG' })).toEqual([]);
  });
});
