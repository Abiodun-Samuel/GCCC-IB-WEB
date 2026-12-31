import { z } from 'zod';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const HTTPS = /^https:\/\/\S+$/i;

const link = z
  .string()
  .trim()
  .max(500, 'Keep the link under 500 characters.')
  .refine((value) => value === '' || HTTPS.test(value), 'Use a link that starts with https://.');

const question = z
  .object({
    key: z.string().optional(),
    label: z.string().trim().min(1, 'Write the question.').max(120, 'Keep the question under 120 characters.'),
    type: z.enum(['text', 'long_text', 'yes_no', 'choice']),
    options_text: z.string(),
    required: z.boolean(),
  })
  .superRefine((value, context) => {
    if (value.type !== 'choice') return;
    const options = linesOf(value.options_text);
    if (options.length < 2) context.addIssue({ code: 'custom', path: ['options_text'], message: 'Give at least 2 choices, one a line.' });
    else if (options.length > 10) context.addIssue({ code: 'custom', path: ['options_text'], message: 'Give 10 choices at most.' });
    else if (new Set(options).size !== options.length) context.addIssue({ code: 'custom', path: ['options_text'], message: 'Each choice must be different.' });
  });

/** The Service choice that means the event isn't part of one. */
export const NO_SERVICE = 'none';

/** A choice question's options: one a line, blanks dropped. */
export const linesOf = (text) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

/** The editor's checks (the server checks again): the event ends after it starts, links are https, questions make sense. */
export const eventSchema = z
  .object({
    title: z.string().trim().min(1, 'Give the event a title.').max(120, 'Keep the title under 120 characters.'),
    description: z.string().max(5000, 'Keep it under 5,000 characters.'),
    venue: z.string().trim().max(200, 'Keep it under 200 characters.'),
    service_id: z.string(),
    starts_on: z.string().regex(DAY, 'Choose the day it starts.'),
    starts_time: z.string().min(1, 'Choose the time it starts.'),
    ends_on: z.string().regex(DAY, 'Choose the day it ends.'),
    ends_time: z.string().min(1, 'Choose the time it ends.'),
    video_url: link,
    audio_url: link,
    featured: z.boolean(),
    published: z.boolean(),
    registration_mode: z.enum(['off', 'anyone', 'members']),
    registration_opens_on: z.string().nullable(),
    registration_closes_on: z.string().nullable(),
    questions: z.array(question).max(10, 'Ask 10 questions at most.'),
  })
  .superRefine((value, context) => {
    if (DAY.test(value.starts_on) && DAY.test(value.ends_on) && value.starts_time && value.ends_time) {
      if (`${value.ends_on}T${value.ends_time}` <= `${value.starts_on}T${value.starts_time}`) {
        context.addIssue({ code: 'custom', path: ['ends_time'], message: 'It must end after it starts.' });
      }
    }
    if (value.registration_opens_on && value.registration_closes_on && value.registration_closes_on < value.registration_opens_on) {
      context.addIssue({ code: 'custom', path: ['registration_closes_on'], message: 'Registration can’t close before it opens.' });
    }
  });

/**
 * The editor's starting values: a new event's (on today, 18:00–21:00,
 * published, no registration, no service), or an event's own. `service_id`
 * is 'none' for an event that isn't part of a service (phase O, item 9).
 * @param {object | null} event the API's event, with `local` (admins)
 * @param {string} today 'YYYY-MM-DD' in the church's time zone
 */
export function eventDefaults(event, today) {
  if (!event) {
    return {
      title: '',
      description: '',
      venue: '',
      service_id: NO_SERVICE,
      starts_on: today,
      starts_time: '18:00',
      ends_on: today,
      ends_time: '21:00',
      video_url: '',
      audio_url: '',
      featured: false,
      published: true,
      registration_mode: 'off',
      registration_opens_on: null,
      registration_closes_on: null,
      questions: [],
    };
  }
  return {
    title: event.title,
    description: event.description ?? '',
    venue: event.venue ?? '',
    service_id: event.service?.id ?? NO_SERVICE,
    starts_on: event.local.starts_on,
    starts_time: event.local.starts_time,
    ends_on: event.local.ends_on,
    ends_time: event.local.ends_time,
    video_url: event.video_url ?? '',
    audio_url: event.audio_url ?? '',
    featured: event.featured,
    published: event.published,
    registration_mode: event.registration.mode,
    registration_opens_on: event.local.registration_opens_on,
    registration_closes_on: event.local.registration_closes_on,
    questions: event.questions.map(({ key, label, type, options, required }) => ({
      key,
      label,
      type,
      options_text: options.join('\n'),
      required,
    })),
  };
}

/** A blank question for the editor. */
export const newQuestion = () => ({ label: '', type: 'text', options_text: '', required: false });

/** The editor's values as the API takes them. */
export function eventBody(values) {
  const blank = (text) => (text.trim() === '' ? null : text.trim());
  return {
    ...values,
    description: blank(values.description),
    venue: blank(values.venue),
    service_id: values.service_id === NO_SERVICE ? null : values.service_id,
    video_url: blank(values.video_url),
    audio_url: blank(values.audio_url),
    registration_opens_on: values.registration_opens_on || null,
    registration_closes_on: values.registration_closes_on || null,
    questions: values.questions.map(({ key, label, type, options_text: optionsText, required }) => ({
      ...(key ? { key } : {}),
      label: label.trim(),
      type,
      options: type === 'choice' ? linesOf(optionsText) : [],
      required,
    })),
  };
}
