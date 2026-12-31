import { z } from 'zod';
import { isValidPhone } from '@/lib/format/phone';

export const SHARE_OPTIONS = Object.freeze([
  { value: 'yes', label: 'Yes, I’d love to' },
  { value: 'no', label: 'No, not now' },
]);

/**
 * What a form checks before it's sent (the server checks again): names, a
 * phone (in the church's country, once it's known), the message, and for a
 * testimony whether they'd share it.
 * @param {{ id: string, noun: string }} kind one of FORM_KINDS
 * @param {string | null} countryCode the church's, or null until its details load
 */
export function formSchema(kind, countryCode) {
  return z.object({
    first_name: z.string().trim().min(1, 'Enter your first name.').max(60, 'Keep it under 60 characters.'),
    last_name: z.string().trim().min(1, 'Enter your last name.').max(60, 'Keep it under 60 characters.'),
    phone: z
      .string()
      .trim()
      .min(1, 'Enter your phone number.')
      .refine((value) => !countryCode || isValidPhone(value, countryCode), 'Enter a valid phone number.'),
    message: z
      .string()
      .trim()
      .min(1, `Write your ${kind.noun}.`)
      .min(3, 'Write a little more.')
      .max(5000, 'Keep it under 5,000 characters.'),
    share:
      kind.id === 'testimony'
        ? z.enum(['yes', 'no'], 'Choose yes or no.')
        : z.string().optional(),
    website: z.string().optional(),
  });
}

/** The send's body: the form's kind and answers, and for a testimony the share choice as true or false. */
export function formBody(kind, values) {
  return {
    kind: kind.id,
    first_name: values.first_name.trim(),
    last_name: values.last_name.trim(),
    phone: values.phone.trim(),
    message: values.message.trim(),
    website: values.website ?? '',
    ...(kind.id === 'testimony' ? { wants_to_share: values.share === 'yes' } : {}),
  };
}
