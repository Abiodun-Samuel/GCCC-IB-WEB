import { describe, expect, test } from 'vitest';
import { formatPhone, isValidPhone, toE164 } from './phone';

describe('isValidPhone', () => {
  test('reads a local number in the church’s country', () => {
    expect(isValidPhone('07911 123456', 'GB')).toBe(true);
    expect(isValidPhone('0803 123 4567', 'GB')).toBe(false);
    expect(isValidPhone('0803 123 4567', 'NG')).toBe(true);
  });

  test('accepts another country’s number written with + and its code', () => {
    expect(isValidPhone('+44 7911 123456', 'NG')).toBe(true);
  });

  test('rejects empty, short and unreadable input, and unknown countries', () => {
    expect(isValidPhone('', 'NG')).toBe(false);
    expect(isValidPhone('12345', 'NG')).toBe(false);
    expect(isValidPhone('call me', 'NG')).toBe(false);
    expect(isValidPhone('0803 123 4567', 'XX')).toBe(false);
  });
});

describe('toE164', () => {
  test('gives the international form the API stores', () => {
    expect(toE164('07911 123456', 'GB')).toBe('+447911123456');
    expect(toE164('0803 123 4567', 'NG')).toBe('+2348031234567');
  });

  test('leaves input it can’t read as typed, for the API to reject', () => {
    expect(toE164('call me', 'NG')).toBe('call me');
  });
});

describe('formatPhone', () => {
  test('shows a number from the church’s country in local form', () => {
    expect(formatPhone('+2348031234567', 'NG')).toBe('0803 123 4567');
  });

  test('shows another country’s number in international form', () => {
    expect(formatPhone('+447911123456', 'NG')).toBe('+44 7911 123456');
  });

  test('shows nothing for no number', () => {
    expect(formatPhone(null, 'NG')).toBe('');
  });
});
