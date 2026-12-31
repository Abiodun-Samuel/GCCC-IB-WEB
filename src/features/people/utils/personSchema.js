import { z } from 'zod';
import { toE164 } from '@/lib/format/phone';
import {
  birthdayPart,
  checkBirthday,
  optionalEmailField,
  optionalPhoneField,
  phoneField,
} from '@/lib/forms/schemas';

/** The form's fields, in screen order (for putting 422 messages on them). */
export const PERSON_FIELDS = Object.freeze([
  'source',
  'first_name',
  'last_name',
  'gender',
  'birth_day',
  'birth_month',
  'phone',
  'whatsapp',
  'email',
  'address',
  'area',
  'city',
  'state',
  'landmark',
  'reached_place',
  'reached_on',
  'member_since',
  'assigned_to_user_id',
  'consent',
]);

const optionalText = (max) => z.string().trim().max(max, `Use ${max} characters or fewer.`);

/**
 * A person's details (people core spec 7.1, 2C items 1, 4 and 8, and a
 * birthday, 2F item 5: a day and a month together, no year). Only the first
 * name, phone and gender are required; adding someone also needs how they
 * came in (phase A), who they're assigned to and the consent tick. Editing
 * keeps how they came in as it is. A member (phase B) needs no phone, no way
 * in and nobody assigned; their "member since" date (round C2) may be empty.
 * The API checks everything again.
 * @param {string} countryCode the church's country, for phones
 * @param {{ forCreate: boolean, today: string, member?: boolean }} options `today` is the church's date ('YYYY-MM-DD')
 */
export const personSchema = (countryCode, { forCreate, today, member = false }) =>
  z
    .object({
      source:
        forCreate && !member
          ? z.enum(['evangelism', 'outreach', 'personal'], 'Say how they came in.')
          : z.string().nullable(),
      first_name: z.string().trim().min(1, 'Enter their first name.').max(60, 'Use 60 characters or fewer.'),
      last_name: optionalText(60),
      phone: member ? optionalPhoneField(countryCode) : phoneField(countryCode, 'Enter their phone number.'),
      whatsapp: optionalPhoneField(countryCode),
      email: optionalEmailField(),
      gender: z.enum(['female', 'male'], 'Choose one.'),
      birth_day: z.string(),
      birth_month: z.string(),
      address: optionalText(255),
      area: optionalText(80),
      city: optionalText(80),
      state: optionalText(80),
      landmark: optionalText(120),
      reached_place: optionalText(120),
      reached_on: z
        .string()
        .refine((value) => value === '' || value <= today, 'The date reached can’t be in the future.'),
      member_since: z
        .string()
        .nullable()
        .optional()
        .refine((value) => !value || value <= today, 'The member since date can’t be in the future.'),
      ...(forCreate && {
        // Kept so personBody sends who they are; only admins choose it (phase B).
        membership: z.enum(['first_timer', 'member']).optional(),
        assigned_to_user_id: member ? z.string() : z.string().min(1, 'Choose who follows them up.'),
        consent: z.boolean().refine((value) => value === true, 'Confirm they agreed to be contacted.'),
      }),
    })
    .superRefine(checkBirthday);

/**
 * The API's shape: phones as E.164 (an empty one as null), the email in
 * lower case, the birthday's day and month as numbers (or nulls), empty text
 * as null, and no place reached for someone from the first-timer form (the
 * field is hidden for them). How they came in, consent and the assignee go
 * only when adding; who they are (`membership`) too, when it was chosen. A
 * member added (phase B) has no way in, no place or date reached, and may
 * have nobody assigned (null). "Member since" goes for a member only (round
 * C2): empty is null, someone who has belonged for years.
 * @param {Record<string, any>} values
 * @param {string} countryCode
 */
export function personBody(values, countryCode) {
  const textOrNull = (value) => (value ? value.trim() || null : null);
  const member = values.membership === 'member';
  const body = {
    first_name: values.first_name.trim(),
    last_name: textOrNull(values.last_name),
    phone: values.phone?.trim() ? toE164(values.phone, countryCode) : null,
    whatsapp: values.whatsapp ? toE164(values.whatsapp, countryCode) : null,
    email: textOrNull(values.email)?.toLowerCase() ?? null,
    gender: values.gender,
    birth_day: birthdayPart(values.birth_day),
    birth_month: birthdayPart(values.birth_month),
    address: textOrNull(values.address),
    area: textOrNull(values.area),
    city: textOrNull(values.city),
    state: textOrNull(values.state),
    landmark: textOrNull(values.landmark),
    reached_place: values.source === 'form' ? null : textOrNull(values.reached_place),
    reached_on: values.reached_on || null,
  };
  if ('member_since' in values) body.member_since = values.member_since || null;
  if ('assigned_to_user_id' in values) body.assigned_to_user_id = values.assigned_to_user_id || null;
  if ('membership' in values) body.membership = values.membership;
  if ('consent' in values) {
    if (!member) body.source = values.source;
    body.consent = values.consent;
  }
  if (member) {
    delete body.reached_place;
    delete body.reached_on;
  } else if ('membership' in values) {
    delete body.member_since;
  }
  return body;
}
