import { Church, MapPin, Sparkles, UserRound } from 'lucide-react';
import { z } from 'zod';
import { GENDERS } from '@/app/session';
import { toE164 } from '@/lib/format/phone';
import { checkBirthday, optionalPhoneField, phoneField } from '@/lib/forms/schemas';

// The first-timer form's questions (phase 2B design 4.2, 2D item 4). Name and
// phone are always asked; the built-in questions below, in the API's order
// (FirstTimerQuestion), and the church's own come from its layout: shown or
// not, required or not, in order. `kind` decides the control and how the
// answer is sent. The date of visit isn't asked: it's the day it's sent.

export const YES_NO = Object.freeze([
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
]);

export const BORN_AGAIN_OPTIONS = Object.freeze([...YES_NO, { value: 'not_sure', label: 'Not sure' }]);
export const MEMBERSHIP_OPTIONS = Object.freeze([...YES_NO, { value: 'maybe', label: 'Maybe' }]);

/**
 * The form's sections, in order: one step each. "About you" also holds the
 * name and phone, which are always asked.
 * @type {readonly { id: string, title: string, description: string, icon: import('react').ComponentType<{ className?: string }> }[]}
 */
export const SECTIONS = Object.freeze([
  { id: 'about', title: 'About you', description: 'So we know who you are.', icon: UserRound },
  { id: 'home', title: 'Where you live', description: 'So someone can come and see you.', icon: MapPin },
  { id: 'visit', title: 'Your visit', description: 'Tell us about today.', icon: Church },
  { id: 'next', title: 'Next steps', description: 'How we can walk with you.', icon: Sparkles },
]);

/** The home address's parts (2C item 8): the person's own fields, with their limits. */
export const ADDRESS_PARTS = Object.freeze([
  { key: 'address', label: 'Street address', hint: 'House number and street.', max: 255 },
  { key: 'area', label: 'Area', hint: 'For example, Bodija.', max: 80 },
  { key: 'city', label: 'City or town', max: 80 },
  { key: 'state', label: 'State', max: 80 },
  { key: 'landmark', label: 'Nearest landmark', hint: 'For example, opposite the mosque.', max: 120 },
]);

/**
 * @typedef {{
 *   key: string,
 *   kind: 'gender' | 'address' | 'text' | 'longText' | 'yesNo' | 'choice' | 'birthday',
 *   section: 'about' | 'home' | 'visit' | 'next',
 *   label: string,
 *   required?: boolean,
 *   custom?: boolean,
 *   detail?: string,
 *   max?: number,
 *   hint?: string,
 *   options?: readonly { value: string, label: string }[],
 * }} Question `detail` says more about the question on the settings page;
 *   `custom` marks the church's own (its answer goes under `custom`).
 */

/** @type {readonly Question[]} The built-in questions, in the API's order. */
export const QUESTIONS = Object.freeze([
  { key: 'gender', kind: 'gender', section: 'about', label: 'Gender', options: GENDERS },
  {
    key: 'home_address',
    kind: 'address',
    section: 'home',
    label: 'Home address',
    detail: 'Street address, area, city or town, state and nearest landmark. Required, it asks for the street, area and city.',
  },
  { key: 'birthday', kind: 'birthday', section: 'about', label: 'Date of birth' },
  { key: 'occupation', kind: 'text', section: 'about', label: 'Occupation', max: 80 },
  { key: 'student', kind: 'yesNo', section: 'about', label: 'Are you a student?' },
  { key: 'born_again', kind: 'choice', section: 'next', label: 'Are you born again?', options: BORN_AGAIN_OPTIONS },
  { key: 'heard_about', kind: 'text', section: 'visit', label: 'How did you hear about us?', max: 120 },
  { key: 'invited_by', kind: 'text', section: 'visit', label: 'Who invited you?', max: 120 },
  { key: 'service_feedback', kind: 'longText', section: 'visit', label: 'How was the service?', max: 1000 },
  { key: 'prayer_request', kind: 'longText', section: 'next', label: 'Prayer request', max: 1000 },
  {
    key: 'membership_interest',
    kind: 'choice',
    section: 'next',
    label: 'Would you like to become a member?',
    options: MEMBERSHIP_OPTIONS,
  },
  { key: 'whatsapp_group', kind: 'yesNo', section: 'next', label: 'Would you like to join our WhatsApp group?' },
]);

/** The kinds of question a church can add (2D item 4), and how each is answered. */
export const CUSTOM_TYPES = Object.freeze([
  { value: 'short', label: 'Short answer', kind: 'text', max: 200 },
  { value: 'paragraph', label: 'Paragraph', kind: 'longText', max: 2000 },
  { value: 'yes_no', label: 'Yes / No', kind: 'yesNo' },
  { value: 'choice', label: 'Choose from a list', kind: 'choice' },
]);

const BUILT_IN = new Map(QUESTIONS.map((question) => [question.key, question]));

/**
 * The layout's questions (as the API sends them) as questions to ask: a
 * built-in one with its words and kind, the church's own with theirs. A key
 * this app doesn't know is left out.
 * @param {{ key: string, section: string, required: boolean, type?: string, label?: string, options?: string[] }[]} layout
 * @returns {Question[]}
 */
export function asQuestions(layout) {
  return layout.flatMap((item) => {
    const builtIn = BUILT_IN.get(item.key);
    if (builtIn) return [{ ...builtIn, required: item.required }];
    const type = CUSTOM_TYPES.find((custom) => custom.value === item.type);
    if (!type) return [];
    return [
      {
        key: item.key,
        kind: type.kind,
        section: item.section,
        label: item.label,
        required: item.required,
        custom: true,
        max: type.max,
        options: type.value === 'choice' ? (item.options ?? []).map((option) => ({ value: option, label: option })) : undefined,
      },
    ];
  });
}

/**
 * The form's steps: About you always (the name and phone are there), then
 * each section with something to ask, in order.
 * @param {Question[]} questions
 */
export const formSteps = (questions) =>
  SECTIONS.map((section) => ({ ...section, questions: questions.filter((question) => question.section === section.id) })).filter(
    (step) => step.id === 'about' || step.questions.length > 0,
  );

/**
 * The fields always asked, in screen order; the email always (phase R, ADR
 * 0054); a WhatsApp number only when it isn't the phone (phase O).
 */
export const ALWAYS_ASKED = Object.freeze(['first_name', 'last_name', 'phone', 'whatsapp_same', 'whatsapp', 'email']);

const EMAIL_MISSING = 'Enter your email address.';
const EMAIL_INVALID = 'Enter an email address like name@example.com.';
const WHATSAPP_MISSING = 'Enter your WhatsApp number, or tick that it’s your phone number.';

/** A question's form fields (the address is five, a birthday two). */
export function questionFields(question) {
  if (question.kind === 'address') return ADDRESS_PARTS.map((part) => part.key);
  if (question.kind === 'birthday') return ['birth_day', 'birth_month'];
  return [question.key];
}

/** A step's form fields, for checking it before the next. */
export const stepFields = (step) => [...(step.id === 'about' ? ALWAYS_ASKED : []), ...step.questions.flatMap(questionFields)];

const text = (max) => z.string().trim().max(max, `Use ${max.toLocaleString('en-GB')} characters or fewer.`);
const requiredText = (max, message) => text(max).min(1, message);
const REQUIRED_ADDRESS = { address: 'Enter your street address.', area: 'Enter your area.', city: 'Enter your city or town.' };

/**
 * The form's rules for the church's questions, each required or not. The API
 * checks everything again.
 * @param {{ country_code: string }} church
 * @param {Question[]} questions the questions asked
 */
export function firstTimerSchema(church, questions) {
  const shape = {
    first_name: requiredText(60, 'Enter your first name.'),
    last_name: text(60),
    phone: phoneField(church.country_code),
    whatsapp_same: z.boolean(),
    whatsapp: optionalPhoneField(church.country_code),
    email: z.string().trim().max(254, 'Use 254 characters or fewer.'),
    website: z.string(),
  };

  for (const question of questions) {
    const { key, required } = question;
    if (question.kind === 'address') {
      for (const part of ADDRESS_PARTS) {
        shape[part.key] = required && REQUIRED_ADDRESS[part.key] ? requiredText(part.max, REQUIRED_ADDRESS[part.key]) : text(part.max);
      }
    }
    if (question.kind === 'text' || question.kind === 'longText') shape[key] = required ? requiredText(question.max, 'Answer this question.') : text(question.max);
    if (['gender', 'yesNo', 'choice'].includes(question.kind)) shape[key] = required ? z.string().min(1, 'Choose one.') : z.string();
    if (question.kind === 'birthday') {
      shape.birth_day = required ? z.string().min(1, 'Choose the day.') : z.string();
      shape.birth_month = required ? z.string().min(1, 'Choose the month.') : z.string();
    }
  }

  return z.object(shape).superRefine((values, context) => {
    if (values.email === '') context.addIssue({ code: 'custom', path: ['email'], message: EMAIL_MISSING });
    else if (!z.email().safeParse(values.email).success) {
      context.addIssue({ code: 'custom', path: ['email'], message: EMAIL_INVALID });
    }
    if (!values.whatsapp_same && values.whatsapp === '') context.addIssue({ code: 'custom', path: ['whatsapp'], message: WHATSAPP_MISSING });
    if (questions.some((question) => question.kind === 'birthday')) checkBirthday(values, context);
  });
}

/**
 * The API's shape: the phone as E.164, the WhatsApp number only when it isn't
 * the phone, the email, empty answers as null, yes/no as
 * true/false, a birthday as numbers, the address as its five parts, the
 * church's own answers under `custom`, and only the questions asked.
 * @param {Record<string, string>} values
 * @param {{ country_code: string }} church
 * @param {Question[]} questions
 */
export function firstTimerBody(values, church, questions) {
  const orNull = (value) => (value?.trim() ? value.trim() : null);
  const body = {
    first_name: values.first_name.trim(),
    last_name: orNull(values.last_name),
    phone: toE164(values.phone, church.country_code),
    ...(values.whatsapp_same ? {} : { whatsapp: toE164(values.whatsapp, church.country_code) }),
    email: values.email.trim(),
    website: values.website,
  };
  const custom = {};

  for (const question of questions) {
    const target = question.custom ? custom : body;
    if (question.kind === 'birthday') {
      body.birth_day = values.birth_day ? Number(values.birth_day) : null;
      body.birth_month = values.birth_month ? Number(values.birth_month) : null;
    } else if (question.kind === 'address') {
      for (const part of ADDRESS_PARTS) body[part.key] = orNull(values[part.key]);
    } else if (question.kind === 'yesNo') {
      target[question.key] = values[question.key] ? values[question.key] === 'yes' : null;
    } else {
      target[question.key] = orNull(values[question.key]);
    }
  }

  if (Object.keys(custom).length > 0) body.custom = custom;
  return body;
}

/**
 * Empty starting values for the questions asked, the city the church's own.
 * @param {Question[]} questions
 * @param {{ city?: string | null }} [church]
 */
export function firstTimerDefaults(questions, church = {}) {
  const values = { first_name: '', last_name: '', phone: '', whatsapp_same: true, whatsapp: '', email: '', website: '' };
  for (const question of questions) {
    if (question.kind === 'birthday') Object.assign(values, { birth_day: '', birth_month: '' });
    else if (question.kind === 'address') {
      for (const part of ADDRESS_PARTS) values[part.key] = part.key === 'city' ? (church.city ?? '') : '';
    } else values[question.key] = '';
  }
  return values;
}
