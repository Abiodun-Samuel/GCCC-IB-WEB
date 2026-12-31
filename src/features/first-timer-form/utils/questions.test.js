import { describe, expect, test } from 'vitest';
import { QUESTIONS, asQuestions, firstTimerBody, firstTimerDefaults, firstTimerSchema, formSteps } from './questions';

const CHURCH = { country_code: 'NG', city: 'Lagos' };
const CHOICE = { key: 'custom_01jservice', section: 'visit', required: true, type: 'choice', label: 'Which service?', options: ['First', 'Second'] };

/** The schema's message for a field, or null when it passes. */
const errorFor = (schema, values, field) => {
  const result = schema.safeParse(values);
  return result.success ? null : (result.error.issues.find((issue) => issue.path[0] === field)?.message ?? null);
};

describe('the first-timer questions (2D item 4)', () => {
  test('the built-ins follow the API’s order, gender first, the address as one, and no date of visit', () => {
    expect(QUESTIONS.map((question) => question.key)).toEqual([
      'gender', 'home_address', 'birthday', 'occupation', 'student', 'born_again', 'heard_about',
      'invited_by', 'service_feedback', 'prayer_request', 'membership_interest', 'whatsapp_group',
    ]);
  });

  test('the layout’s questions take their words and kind, required or not; the church’s own keep theirs', () => {
    // Email is always asked now, so a layout's old email entry is left out like any unknown key (2E).
    const questions = asQuestions([
      { key: 'occupation', section: 'about', required: false },
      CHOICE,
      { key: 'shoe_size', section: 'about', required: true },
      { key: 'email', section: 'about', required: true },
    ]);

    expect(questions).toHaveLength(2);
    expect(questions[0]).toMatchObject({ key: 'occupation', kind: 'text', label: 'Occupation', required: false });
    expect(questions[1]).toMatchObject({ key: 'custom_01jservice', kind: 'choice', label: 'Which service?', required: true, custom: true });
    expect(questions[1].options).toEqual([{ value: 'First', label: 'First' }, { value: 'Second', label: 'Second' }]);
  });

  test('steps: About you always, then each section with something to ask, in order', () => {
    const steps = formSteps(asQuestions([{ key: 'prayer_request', section: 'next', required: false }, CHOICE]));

    expect(steps.map((step) => step.id)).toEqual(['about', 'visit', 'next']);
    expect(steps[1].questions.map((question) => question.key)).toEqual(['custom_01jservice']);
  });

  test('a required answer must be given; an optional one may be left', () => {
    const questions = asQuestions([
      { key: 'home_address', section: 'home', required: true },
      { key: 'occupation', section: 'about', required: false },
      CHOICE,
    ]);
    const schema = firstTimerSchema(CHURCH, questions);
    const values = { ...firstTimerDefaults(questions, CHURCH), first_name: 'Ada', phone: '0803 123 4567' };

    // Phase R: always required; a made-up address will do.
    expect(errorFor(schema, values, 'email')).toBe('Enter your email address.');
    expect(errorFor(schema, { ...values, no_email: true }, 'email')).toBe('Enter your email address.');
    expect(errorFor(schema, { ...values, email: 'none@none.com' }, 'email')).toBeNull();
    expect(errorFor(schema, { ...values, email: 'ada@' }, 'email')).toBe('Enter an email address like name@example.com.');
    expect(errorFor(schema, values, 'address')).toBe('Enter your street address.');
    expect(errorFor(schema, values, 'area')).toBe('Enter your area.');
    expect(errorFor(schema, values, 'city')).toBeNull();
    expect(errorFor(schema, values, 'occupation')).toBeNull();
    expect(errorFor(schema, values, 'custom_01jservice')).toBe('Choose one.');
  });

  test('a birthday needs its day and month together, and a real date', () => {
    const questions = asQuestions([{ key: 'birthday', section: 'about', required: false }]);
    const schema = firstTimerSchema(CHURCH, questions);
    const base = { ...firstTimerDefaults(questions, CHURCH), first_name: 'Ada', phone: '0803 123 4567' };

    expect(errorFor(schema, { ...base, birth_day: '7' }, 'birth_month')).toBe('Choose the month too.');
    expect(errorFor(schema, { ...base, birth_day: '31', birth_month: '4' }, 'birth_day')).toBe('Choose a real date.');
    expect(errorFor(schema, { ...base, birth_day: '29', birth_month: '2' }, 'birth_day')).toBeNull();
  });

  test('the body: phone as E.164, empty answers as null, yes/no as booleans, the church’s own under custom, no date of visit', () => {
    const questions = asQuestions([
      { key: 'gender', section: 'about', required: true },
      { key: 'whatsapp_group', section: 'next', required: false },
      { key: 'home_address', section: 'home', required: false },
      CHOICE,
      { key: 'custom_01jyesno', section: 'next', required: false, type: 'yes_no', label: 'Driving?' },
    ]);
    const values = {
      ...firstTimerDefaults(questions, CHURCH),
      first_name: ' Ada ',
      phone: '0803 123 4567',
      gender: 'female',
      whatsapp_group: 'yes',
      custom_01jservice: 'Second',
      custom_01jyesno: 'no',
      email: ' ada@example.com ',
    };

    const body = firstTimerBody(values, CHURCH, questions);

    expect(body).toMatchObject({
      first_name: 'Ada',
      last_name: null,
      phone: '+2348031234567',
      gender: 'female',
      whatsapp_group: true,
      address: null,
      city: 'Lagos',
      custom: { custom_01jservice: 'Second', custom_01jyesno: false },
    });
    expect(body).not.toHaveProperty('visit_date');
    expect(body).toMatchObject({ email: 'ada@example.com' });
    expect(body).not.toHaveProperty('no_email');
    // Phase R: the email always goes; there's no "no email" any more.
    expect(firstTimerBody({ ...values, email: ' none@none.com ', no_email: true }, CHURCH, questions)).toMatchObject({ email: 'none@none.com' });
    expect(firstTimerBody({ ...values, no_email: true }, CHURCH, questions)).not.toHaveProperty('no_email');
    expect(firstTimerDefaults(questions, CHURCH)).not.toHaveProperty('no_email');
  });

  // Phase O (owner, 2026-12-13): WhatsApp only when it isn't the phone.
  test('WhatsApp starts as the phone and sends nothing; a different number is needed, checked and sent as E.164', () => {
    const questions = asQuestions([]);
    const schema = firstTimerSchema(CHURCH, questions);
    const values = { ...firstTimerDefaults(questions, CHURCH), first_name: 'Ada', phone: '0803 123 4567', email: 'ada@example.com' };

    expect(values).toMatchObject({ whatsapp: '', whatsapp_same: true });
    expect(errorFor(schema, values, 'whatsapp')).toBeNull();
    expect(firstTimerBody(values, CHURCH, questions)).not.toHaveProperty('whatsapp');

    const different = { ...values, whatsapp_same: false };
    expect(errorFor(schema, different, 'whatsapp')).toBe('Enter your WhatsApp number, or tick that it’s your phone number.');
    expect(errorFor(schema, { ...different, whatsapp: '0812 34' }, 'whatsapp')).not.toBeNull();
    expect(errorFor(schema, { ...different, whatsapp: '0812 345 6789' }, 'whatsapp')).toBeNull();
    expect(firstTimerBody({ ...different, whatsapp: '0812 345 6789' }, CHURCH, questions)).toMatchObject({ whatsapp: '+2348123456789' });
  });
});
