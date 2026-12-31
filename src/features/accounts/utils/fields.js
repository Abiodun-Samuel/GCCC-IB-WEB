import { z } from 'zod';
import { isSuperAdmin, ROLE_LABELS } from '@/app/session';
import { toE164 } from '@/lib/format/phone';
import { emailField, optionalPhoneField, personNameFields } from '@/lib/forms/schemas';

// The account fields shared by "Add a member" and the account page.

export const ROLE_OPTIONS = Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }));

/**
 * The roles the signed-in account may give (phase A): a super admin gives any
 * of the three; an admin adds and keeps members only (the API checks too).
 */
export const roleOptionsFor = (me) => (isSuperAdmin(me) ? ROLE_OPTIONS : ROLE_OPTIONS.filter((option) => option.value === 'worker'));

/** @param {string} countryCode the church's country, for the phone */
export const accountFieldsSchema = (countryCode) => ({
  ...personNameFields('their'),
  email: emailField('Enter their email address.'),
  phone: optionalPhoneField(countryCode),
  gender: z.enum(['female', 'male'], 'Choose one.'),
  role: z.enum(Object.keys(ROLE_LABELS), 'Choose a role.'),
});

/** The API's shape: phone as E.164 or null. */
export const accountFieldsBody = (values, countryCode) => ({
  ...values,
  phone: values.phone ? toE164(values.phone, countryCode) : null,
});
