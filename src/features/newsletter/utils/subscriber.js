import { z } from 'zod';
import { emailField } from '@/lib/forms/schemas';

export const SUBSCRIBER_FIELDS = Object.freeze(['first_name', 'email', 'same_person']);

/** The API's longest first name on the list. */
const NAME_MAX = 100;
const address = emailField('Enter their email address.');

export const isNewAddress = (email, subscriber) => email.trim().toLowerCase() !== subscriber.email;

/**
 * Checks a subscriber's details before they're sent; the API checks them
 * again (ADR 0069). The address is only looked at when it's a new one, and
 * then an admin says it's the same person's.
 * @param {{ email: string }} subscriber as they are now
 */
export const subscriberSchema = (subscriber) =>
  z
    .object({
      first_name: z.string().trim().max(NAME_MAX, 'That first name is too long.'),
      email: z.string().trim(),
      same_person: z.boolean(),
    })
    .superRefine(({ email, same_person: samePerson }, context) => {
      if (!isNewAddress(email, subscriber)) return;
      const checked = address.safeParse(email);
      if (!checked.success) context.addIssue({ code: 'custom', path: ['email'], message: checked.error.issues[0].message });
      else if (!samePerson) context.addIssue({ code: 'custom', path: ['same_person'], message: 'Confirm it’s the same person’s address.' });
    });

export const subscriberValues = ({ first_name: firstName, email }) => ({ first_name: firstName ?? '', email, same_person: false });

/** What's sent: an address only when it's a new one. */
export const subscriberBody = ({ first_name: firstName, email }, subscriber) => ({
  first_name: firstName || null,
  ...(isNewAddress(email, subscriber) && { email, same_person: true }),
});
