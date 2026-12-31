import { z } from 'zod';

// The API's limits (MessageBodyRequest, StartConversationRequest, Conversation::MAX_PEOPLE).
export const BODY_MAX = 4000;
export const TITLE_MAX = 80;
export const MOST_OTHERS = 19;

/** A message's words, wherever they're written. */
export const bodyRule = z
  .string()
  .trim()
  .min(1, 'Write a message.')
  .max(BODY_MAX, 'Use 4,000 characters or fewer.');

/** A message on its own: sent in a conversation, or changed. */
export const messageSchema = z.object({ body: bodyRule });
