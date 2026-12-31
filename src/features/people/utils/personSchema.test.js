import { describe, expect, test } from 'vitest';
import { personBody, personSchema } from './personSchema';

const valid = {
  source: 'outreach',
  first_name: 'Ada',
  last_name: '',
  phone: '0803 123 4567',
  whatsapp: '',
  email: '',
  gender: 'female',
  birth_day: '',
  birth_month: '',
  address: '',
  area: 'Bodija',
  city: '',
  state: '',
  landmark: '',
  reached_place: 'Bodija market',
  reached_on: '2026-12-02',
  assigned_to_user_id: 'U1',
  consent: true,
};

/** The edit form's values: no assignee or consent. */
const editing = Object.fromEntries(
  Object.entries(valid).filter(([key]) => key !== 'consent' && key !== 'assigned_to_user_id'),
);

/** The first message per field, as the form shows it. */
const errorsOf = (schema, values) => {
  const errors = {};
  for (const issue of schema.safeParse(values).error?.issues ?? []) errors[issue.path[0]] ??= issue.message;
  return errors;
};

describe('personSchema', () => {
  test('needs first name, phone, gender and consent', () => {
    const schema = personSchema('NG', { forCreate: true, today: '2026-12-02' });

    expect(schema.safeParse(valid).success).toBe(true);
    expect(
      errorsOf(schema, { ...valid, source: '', first_name: ' ', phone: '', gender: '', consent: false }),
    ).toEqual({
      source: 'Say how they came in.',
      first_name: 'Enter their first name.',
      phone: 'Enter their phone number.',
      gender: 'Choose one.',
      consent: 'Confirm they agreed to be contacted.',
    });
  });

  test('takes a missing last name, and refuses a bad phone or WhatsApp number', () => {
    const schema = personSchema('NG', { forCreate: true, today: '2026-12-02' });

    expect(errorsOf(schema, { ...valid, phone: '123', whatsapp: '999' })).toEqual({
      phone: 'Enter a valid Nigeria phone number, or start with + and the country code.',
      whatsapp: 'Enter a valid Nigeria phone number, or start with + and the country code.',
    });
  });

  test('refuses a date reached after today in the church’s time zone', () => {
    const schema = personSchema('NG', { forCreate: true, today: '2026-12-02' });

    expect(errorsOf(schema, { ...valid, reached_on: '2026-12-03' })).toEqual({
      reached_on: 'The date reached can’t be in the future.',
    });
  });

  test('takes a birthday as a day and a month together, and only a real date (2F item 5)', () => {
    const schema = personSchema('NG', { forCreate: true, today: '2026-12-02' });

    expect(schema.safeParse({ ...valid, birth_day: '29', birth_month: '2' }).success).toBe(true);
    expect(errorsOf(schema, { ...valid, birth_day: '7' })).toEqual({ birth_month: 'Choose the month too.' });
    expect(errorsOf(schema, { ...valid, birth_month: '3' })).toEqual({ birth_day: 'Choose the day too.' });
    expect(errorsOf(schema, { ...valid, birth_day: '31', birth_month: '2' })).toEqual({
      birth_day: 'Choose a real date.',
    });
  });

  test('a member needs no phone, no way in and nobody assigned (phase B)', () => {
    const schema = personSchema('NG', { forCreate: true, today: '2026-12-02', member: true });

    expect(schema.safeParse({ ...valid, source: '', phone: '', assigned_to_user_id: '' }).success).toBe(true);
    expect(errorsOf(schema, { ...valid, phone: '123' })).toEqual({
      phone: 'Enter a valid Nigeria phone number, or start with + and the country code.',
    });
  });

  test('has no consent or assignee when editing', () => {
    const schema = personSchema('NG', { forCreate: false, today: '2026-12-02' });

    expect(schema.safeParse(editing).success).toBe(true);
    expect(schema.shape).not.toHaveProperty('consent');
    expect(schema.shape).not.toHaveProperty('assigned_to_user_id');
  });
});

describe('personBody', () => {
  test('sends E.164 numbers and nulls for empty text', () => {
    expect(personBody({ ...valid, whatsapp: '0809 000 0003', email: ' Ada@Example.COM ' }, 'NG')).toEqual({
      first_name: 'Ada',
      last_name: null,
      phone: '+2348031234567',
      whatsapp: '+2348090000003',
      email: 'ada@example.com',
      gender: 'female',
      birth_day: null,
      birth_month: null,
      address: null,
      area: 'Bodija',
      city: null,
      state: null,
      landmark: null,
      reached_place: 'Bodija market',
      reached_on: '2026-12-02',
      assigned_to_user_id: 'U1',
      source: 'outreach',
      consent: true,
    });
  });

  test('sends a member with who they are, no way in, no place or date reached, and maybe nobody (phase B)', () => {
    const body = personBody({ ...valid, membership: 'member', phone: '', assigned_to_user_id: '' }, 'NG');

    expect(body).toMatchObject({ membership: 'member', phone: null, assigned_to_user_id: null, consent: true });
    expect(body).not.toHaveProperty('source');
    expect(body).not.toHaveProperty('reached_on');
    expect(body).not.toHaveProperty('reached_place');
    expect(personBody({ ...valid, membership: 'first_timer' }, 'NG')).toMatchObject({
      membership: 'first_timer',
      source: 'outreach',
      reached_on: '2026-12-02',
    });
  });

  test('sends the birthday as numbers, or nulls when there is none', () => {
    expect(personBody({ ...valid, birth_day: '7', birth_month: '3' }, 'NG')).toMatchObject({
      birth_day: 7,
      birth_month: 3,
    });
    expect(personBody(valid, 'NG')).toMatchObject({ birth_day: null, birth_month: null });
  });

  test('sends no place reached for someone from the first-timer form (the field is hidden for them)', () => {
    expect(personBody({ ...valid, source: 'form' }, 'NG').reached_place).toBeNull();
  });

  test('sends how they came in only when adding (phase A)', () => {
    expect(personBody(editing, 'NG')).not.toHaveProperty('source');
    expect(personBody(valid, 'NG')).toMatchObject({ source: 'outreach' });
  });

  test('refuses an email that isn’t one', () => {
    const schema = personSchema('NG', { forCreate: true, today: '2026-12-02' });
    expect(errorsOf(schema, { ...valid, email: 'ada@' })).toEqual({
      email: 'Enter an email address like name@example.com.',
    });
  });

  test('leaves out what the form doesn’t have (editing)', () => {
    expect(personBody(editing, 'NG')).not.toHaveProperty('consent');
    expect(personBody(editing, 'NG')).not.toHaveProperty('assigned_to_user_id');
  });
});
