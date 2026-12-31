import { z } from 'zod';
import { countryName, isValidPhone } from '../format/phone';
import { isOnNetwork, isWebAddress } from '../format/social';

// Field rules shared by the forms, so the same field says the same thing
// everywhere. The API is the authority; these are for quick feedback.

/** A required field that must not be empty. */
export const requiredText = (message) => z.string().min(1, message);

/**
 * For a schema's `superRefine`: a birthday's day and month (BirthdayField's
 * `birth_day` and `birth_month`, as strings) come together and make a real
 * date. 2000 is a leap year, so 29 February passes; the API checks a year.
 * @param {{ birth_day?: string, birth_month?: string }} values
 * @param {import('zod').RefinementCtx} context
 */
export function checkBirthday(values, context) {
  const day = Number(values.birth_day);
  const month = Number(values.birth_month);
  if (!values.birth_day && !values.birth_month) return;
  if (!values.birth_day) context.addIssue({ code: 'custom', path: ['birth_day'], message: 'Choose the day too.' });
  else if (!values.birth_month) context.addIssue({ code: 'custom', path: ['birth_month'], message: 'Choose the month too.' });
  else if (new Date(Date.UTC(2000, month - 1, day)).getUTCDate() !== day) {
    context.addIssue({ code: 'custom', path: ['birth_day'], message: 'Choose a real date.' });
  }
}

/** A birthday select's value as the API takes it: a number, or null when not chosen. */
export const birthdayPart = (value) => (value ? Number(value) : null);

/**
 * A person's first and last name (ADR 0012), each 1 to 60 characters once
 * trimmed. `who` words the messages: "Enter their first name." or "Enter your …".
 * @param {'their' | 'your'} who
 */
export const personNameFields = (who) => ({
  first_name: z.string().trim().min(1, `Enter ${who} first name.`).max(60, 'Use 60 characters or fewer.'),
  last_name: z.string().trim().min(1, `Enter ${who} last name.`).max(60, 'Use 60 characters or fewer.'),
});

/**
 * A required email address (trimmed).
 * @param {string} [requiredMessage] when it's someone else's, e.g. "Enter the admin’s email address."
 */
export const emailField = (requiredMessage = 'Enter your email address.') =>
  z.string().trim().min(1, requiredMessage).pipe(z.email('Enter an email address like name@example.com.'));

const invalidPhone = (countryCode) =>
  `Enter a valid ${countryName(countryCode)} phone number, or start with + and the country code.`;

/**
 * A required phone number, valid in the church's country (or written with +
 * and another country's code). Send it with `toE164` from lib/phone.
 * @param {string} countryCode
 * @param {string} [requiredMessage] when it's someone else's, e.g. "Enter their phone number."
 */
export const phoneField = (countryCode, requiredMessage = 'Enter your phone number.') =>
  z
    .string()
    .trim()
    .min(1, requiredMessage)
    .refine((value) => isValidPhone(value, countryCode), invalidPhone(countryCode));

/**
 * Like phoneField, but may be left empty ('').
 * @param {string} countryCode
 */
export const optionalPhoneField = (countryCode) =>
  z
    .string()
    .trim()
    .refine((value) => value === '' || isValidPhone(value, countryCode), invalidPhone(countryCode));

/** An optional email address ('' when left empty). */
export const optionalEmailField = () =>
  z
    .string()
    .trim()
    .max(254, 'Use 254 characters or fewer.')
    .refine((value) => value === '' || z.email().safeParse(value).success, 'Enter an email address like name@example.com.');

/** An optional full web address ('' when left empty). */
export const optionalWebsiteField = () =>
  z
    .string()
    .trim()
    .max(255, 'Use 255 characters or fewer.')
    .refine((value) => value === '' || isWebAddress(value), 'Enter the full web address, starting with https://.');

/**
 * An optional link to the church's page on one social network ('' when left empty).
 * @param {{ label: string, hosts: readonly string[] }} network one of SOCIAL_NETWORKS
 */
export const optionalSocialLinkField = (network) =>
  z
    .string()
    .trim()
    .max(255, 'Use 255 characters or fewer.')
    .refine((value) => value === '' || isOnNetwork(value, network), `Enter a link to your ${network.label} page.`);

/** A new password typed twice. Spread into a z.object, then add `passwordsMatch`. */
export const passwordFields = {
  password: z.string().min(12, 'Use at least 12 characters.'),
  password_confirmation: z.string(),
};

/** `.refine(...passwordsMatch)`: puts "Passwords don't match" on the second field. */
export const passwordsMatch = [
  (values) => values.password === values.password_confirmation,
  { error: 'Passwords don’t match.', path: ['password_confirmation'] },
];

/** A new password with its confirmation. */
export const passwordSchema = z.object(passwordFields).refine(...passwordsMatch);
