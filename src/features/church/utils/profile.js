import { optionalEmailField, optionalPhoneField, optionalSocialLinkField, optionalWebsiteField } from '@/lib/forms/schemas';
import { toE164 } from '@/lib/format/phone';
import { SOCIAL_NETWORKS } from '@/lib/format/social';
import { z } from 'zod';

// The church's details beyond its name (round C2): where it is, how to reach
// it and its social links. They fill every page's footer and the emails'.

/** The phone fields, stored in E.164 and checked against the church's country. */
const PHONE_FIELDS = Object.freeze(['contact_phone', 'whatsapp_phone']);

/** The profile fields, in screen order, for mapping server errors. */
export const PROFILE_FIELDS = Object.freeze([
  'address',
  'city',
  'postal_code',
  'state',
  'map_url',
  'contact_phone',
  'whatsapp_phone',
  'contact_email',
  'website',
  ...SOCIAL_NETWORKS.map((network) => network.field),
]);

const optionalText = (max) => z.string().trim().max(max, `Use ${max} characters or fewer.`);

/** A map's https address, or nothing (it's shown as a link). */
const optionalMapField = () =>
  z
    .string()
    .trim()
    .max(255, 'Use 255 characters or fewer.')
    .refine((value) => value === '' || /^https:\/\/[^\s]+$/i.test(value), {
      message: 'Enter the map’s full web address, starting with https://.',
    });

/**
 * The zod shape of the profile fields; spread into a form's z.object.
 * @param {string} countryCode the church's country, for the phone numbers
 */
export const profileShape = (countryCode) => ({
  address: optionalText(200),
  city: optionalText(80),
  postal_code: optionalText(12),
  state: optionalText(80),
  map_url: optionalMapField(),
  contact_phone: optionalPhoneField(countryCode),
  whatsapp_phone: optionalPhoneField(countryCode),
  contact_email: optionalEmailField(),
  website: optionalWebsiteField(),
  ...Object.fromEntries(SOCIAL_NETWORKS.map((network) => [network.field, optionalSocialLinkField(network)])),
});

/**
 * The form's starting values from a church ('' for anything not set).
 * @param {Record<string, string | null>} church
 */
export const profileValues = (church) => Object.fromEntries(PROFILE_FIELDS.map((field) => [field, church[field] ?? '']));

/**
 * The request body for the profile fields: empty means null, the phones in E.164.
 * @param {Record<string, string>} values
 * @param {string} countryCode
 */
export const profileBody = (values, countryCode) =>
  Object.fromEntries(
    PROFILE_FIELDS.map((field) => {
      const value = values[field]?.trim() ?? '';
      if (value === '') return [field, null];
      return [field, PHONE_FIELDS.includes(field) ? toE164(value, countryCode) : value];
    }),
  );

/**
 * A form schema: `shape` plus the profile fields, the phones checked against
 * the church's country.
 * @param {Record<string, z.ZodType>} shape the form's other fields
 * @param {string} countryCode
 */
export const withProfile = (shape, countryCode) =>
  z
    .object({
      ...shape,
      ...profileShape(countryCode),
      contact_phone: z.string().trim(),
      whatsapp_phone: z.string().trim(),
    })
    .superRefine((values, context) => {
      for (const field of PHONE_FIELDS) {
        const phone = optionalPhoneField(countryCode).safeParse(values[field]);
        if (!phone.success) {
          context.addIssue({ code: 'custom', path: [field], message: phone.error.issues[0].message });
        }
      }
    });
