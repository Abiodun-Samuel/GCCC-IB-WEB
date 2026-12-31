import { getExampleNumber, isValidPhoneNumber, parsePhoneNumberFromString } from 'libphonenumber-js';
import mobileExamples from 'libphonenumber-js/mobile/examples';

// Phone numbers are read as local numbers in the church's country unless they
// start with + and a country code, the same way the API reads them
// (libphonenumber on both sides), and are sent in E.164 form.

/**
 * @param {string} value
 * @param {string} countryCode ISO 3166-1 alpha-2, e.g. 'NG'
 */
export function isValidPhone(value, countryCode) {
  try {
    return isValidPhoneNumber(String(value).trim(), countryCode);
  } catch {
    return false; // an unknown country code
  }
}

/**
 * The international (E.164) form, e.g. '+2348031234567'. Input it can't read
 * is returned as typed, for the API to reject with its own message.
 * @param {string} value
 * @param {string} countryCode
 */
export function toE164(value, countryCode) {
  try {
    return parsePhoneNumberFromString(String(value).trim(), countryCode)?.number ?? value;
  } catch {
    return value;
  }
}

/**
 * The country's name in English, e.g. 'United Kingdom' for 'GB'.
 * @param {string} countryCode
 */
export function countryName(countryCode) {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(countryCode) ?? countryCode;
  } catch {
    return countryCode;
  }
}

/**
 * A stored (E.164) number for display: local form for the church's country,
 * international form otherwise, '' for none.
 * @param {string | null | undefined} value
 * @param {string} countryCode
 */
export function formatPhone(value, countryCode) {
  if (!value) return '';
  const number = parsePhoneNumberFromString(value);
  if (!number) return value;
  return number.country === countryCode ? number.formatNational() : number.formatInternational();
}

/**
 * A number as typed, tidied for reading (phase O): a valid one as the church's
 * country writes it ('0803 123 4567'), or internationally for another country;
 * anything else trimmed, for the form's own check to explain.
 * @param {string} value
 * @param {string} countryCode
 */
export function tidyPhone(value, countryCode) {
  const typed = String(value ?? '').trim();
  return typed !== '' && isValidPhone(typed, countryCode)
    ? formatPhone(toE164(typed, countryCode), countryCode)
    : typed;
}

/**
 * A mobile number in the country's own way of writing it, for a hint:
 * '0802 123 4567' for Nigeria. Empty for a country it has no example for.
 * @param {string} countryCode
 */
export function examplePhone(countryCode) {
  try {
    return getExampleNumber(countryCode, mobileExamples)?.formatNational() ?? '';
  } catch {
    return '';
  }
}
