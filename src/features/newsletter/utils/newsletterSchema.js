import { z } from 'zod';
import { messageSchema } from '@/features/messages';

/** A newsletter before it's sent: an email's own checks, and who it goes to (ADR 0069). A draft is saved without them. */
export const newsletterSchema = messageSchema.and(
  z.object({
    audience: z
      .object({ groups: z.array(z.string()), unit_ids: z.array(z.string()) })
      .refine(({ groups, unit_ids: units }) => groups.length + units.length > 0, 'Choose who it goes to.'),
  }),
);
