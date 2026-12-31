import { describe, expect, test } from 'vitest';
import { addressLines } from './address';

describe('addressLines', () => {
  test('puts the street first, then area, city and state on one line', () => {
    expect(addressLines({ address: '12 Ring Road', area: 'Bodija', city: 'Ibadan', state: 'Oyo' })).toEqual([
      '12 Ring Road',
      'Bodija, Ibadan, Oyo',
    ]);
  });

  test('writes the postcode after its city, as on an envelope (phase N)', () => {
    expect(addressLines({ address: '13 Ayo Oluwole Street', city: 'Ibadan', postal_code: '200284', state: 'Oyo' })).toEqual([
      '13 Ayo Oluwole Street',
      'Ibadan 200284, Oyo',
    ]);
    expect(addressLines({ address: null, city: null, postal_code: '200284', state: null })).toEqual(['200284']);
  });

  test('leaves out what wasn’t given', () => {
    expect(addressLines({ address: null, area: 'Bodija', city: '', state: null })).toEqual(['Bodija']);
    expect(addressLines({ address: null, area: null, city: null, state: null })).toEqual([]);
  });
});
