import { z } from 'zod';
import { hasPicture, hasWords } from './placeholders';

/** The API's limits (StoreMessageRequest, SaveMessageTemplateRequest). */
export const SUBJECT_MAX = 150;
export const NAME_MAX = 80;

const subject = z.string().trim().min(1, 'Write a subject.').max(SUBJECT_MAX, `Keep the subject to ${SUBJECT_MAX} characters.`);
// Words or a picture (phase B): a picture alone is a message.
const bodyHtml = z.string().refine((html) => hasWords(html) || hasPicture(html), 'Write the message.');

/** The composer: what it says, and when it goes (a date and a time in the church's time zone when later). */
export const messageSchema = z
  .object({
    subject,
    body_html: bodyHtml,
    when: z.enum(['now', 'later']),
    send_date: z.string().nullable(),
    send_time: z.string(),
  })
  .superRefine((values, context) => {
    if (values.when === 'later' && !values.send_date) {
      context.addIssue({ code: 'custom', path: ['send_date'], message: 'Choose a day.' });
    }
  });

/** The fields a server error can name, in screen order. */
export const MESSAGE_FIELDS = ['subject', 'body_html', 'send_date', 'send_time'];

/** An email that goes now, to people already known (everyone registered for an event, phase P): its subject and words. */
export const emailSchema = z.object({ subject, body_html: bodyHtml });

export const EMAIL_FIELDS = ['subject', 'body_html'];

/** A template: its name, subject and words. */
export const templateSchema = emailSchema.extend({
  name: z.string().trim().min(1, 'Name the template.').max(NAME_MAX, `Keep the name to ${NAME_MAX} characters.`),
});

export const TEMPLATE_FIELDS = ['name', 'subject', 'body_html'];

/** The API's limit on a message's words sent by hand (MessageByHandRules, round C2). */
export const WORDS_MAX = 4000;

/** A message by WhatsApp: its words, the placeholders filled for each person on the checklist. */
export const byHandSchema = z.object({
  words: z.string().trim().min(1, 'Write the message.').max(WORDS_MAX, 'The message is too long. Keep it under 4,000 characters.'),
});

export const BY_HAND_FIELDS = ['words'];
