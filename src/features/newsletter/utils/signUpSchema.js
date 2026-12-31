import { z } from 'zod';
import { emailField, personNameFields } from '@/lib/forms/schemas';

/** The sign-up's fields, in screen order. */
export const SIGN_UP_FIELDS = Object.freeze(['first_name', 'email']);

/** What the sign-up checks before it's sent (the server checks again). */
export const signUpSchema = z.object({
  first_name: personNameFields('your').first_name,
  email: emailField(),
  website: z.string().optional(),
});
