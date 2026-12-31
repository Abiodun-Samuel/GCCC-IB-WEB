import { z } from 'zod';
import { emailField, optionalPhoneField, personNameFields } from '@/lib/forms/schemas';

/** The form's fields, in screen order. */
export const CONTACT_FIELDS = Object.freeze(['first_name', 'last_name', 'email', 'phone', 'subject', 'message']);

/**
 * What the contact form checks before it's sent (the server checks again).
 * @param {string | null} countryCode the church's, to check the phone; null until its details load
 */
export const contactSchema = (countryCode) =>
  z.object({
    ...personNameFields('your'),
    email: emailField(),
    phone: countryCode ? optionalPhoneField(countryCode) : z.string().trim(),
    subject: z.string().trim().min(1, 'Enter a subject.').max(120, 'Use 120 characters or fewer.'),
    message: z.string().trim().min(1, 'Write your message.').min(3, 'Write a little more.').max(5000, 'Use 5,000 characters or fewer.'),
    website: z.string().optional(),
  });

/** The send's body: a phone left empty is null. */
export const contactBody = ({ website, ...values }) => ({
  kind: 'contact',
  ...values,
  phone: values.phone || null,
  website: website ?? '',
});
