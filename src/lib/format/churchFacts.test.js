import { describe, expect, test } from 'vitest';
import { aChurchProfile } from '@/test/fixtures';
import { churchFacts } from './churchFacts';

describe('churchFacts', () => {
  test('nothing until the church’s details are there', () => {
    expect(churchFacts(null)).toEqual({ address: '', street: '', mapEmbedUrl: null, mapUrl: null, directionsUrl: null, contacts: [], whatsApp: null, socials: [] });
  });

  test('maps the church by its name and address, with directions, contacts and socials', () => {
    const facts = churchFacts(
      aChurchProfile({
        address: 'Plot 13, Ayo Oluwole Street',
        city: 'Ibadan',
        postal_code: '200284',
        state: 'Oyo',
        contact_phone: '+2348031234567',
        contact_email: 'hello@example.org',
        socials: [{ network: 'youtube', url: 'https://youtube.com/@gccc', label: 'YouTube' }],
      }),
    );

    expect(facts.address).toBe('GCCC Ibadan, Plot 13, Ayo Oluwole Street, Ibadan 200284, Oyo');
    expect(facts.mapEmbedUrl).toContain(encodeURIComponent('GCCC Ibadan, Plot 13, Ayo Oluwole Street, Ibadan 200284, Oyo'));
    expect(facts.street).toBe('Plot 13, Ayo Oluwole Street, Ibadan 200284, Oyo');
    expect(facts.mapUrl).toBe(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(facts.address)}`);
    expect(facts.directionsUrl).toContain('/maps/dir/');
    expect(facts.contacts.map((contact) => contact.link)).toEqual(['tel:+2348031234567', 'mailto:hello@example.org']);
    expect(facts.whatsApp).toBeNull();
    expect(facts.socials).toEqual([{ network: 'youtube', href: 'https://youtube.com/@gccc', label: 'YouTube' }]);
  });

  test('its WhatsApp, when it has a number for it', () => {
    expect(churchFacts(aChurchProfile({ whatsapp_phone: '+2348055550000' })).whatsApp).toEqual({ value: '0805 555 0000', link: 'https://wa.me/2348055550000' });
  });

  test('the church’s own map link wins, for the map and for directions', () => {
    const facts = churchFacts(aChurchProfile({ map_url: 'https://maps.app.goo.gl/x' }));
    expect([facts.mapUrl, facts.directionsUrl]).toEqual(['https://maps.app.goo.gl/x', 'https://maps.app.goo.gl/x']);
  });
});
