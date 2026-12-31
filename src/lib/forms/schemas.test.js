import { describe, expect, test } from 'vitest';
import { optionalPhoneField, passwordSchema, phoneField } from './schemas';

const messages = (result) => result.error.issues.map((issue) => [issue.path.join('.'), issue.message]);

describe('passwordSchema', () => {
  test('accepts 12 or more characters typed twice the same', () => {
    expect(
      passwordSchema.safeParse({ password: 'twelve chars', password_confirmation: 'twelve chars' }).success,
    ).toBe(true);
  });

  test('needs at least 12 characters', () => {
    const result = passwordSchema.safeParse({ password: 'short', password_confirmation: 'short' });
    expect(messages(result)).toEqual([['password', 'Use at least 12 characters.']]);
  });

  test('says when the two don’t match, on the second field', () => {
    const result = passwordSchema.safeParse({
      password: 'a long password',
      password_confirmation: 'a long passwork',
    });
    expect(messages(result)).toEqual([['password_confirmation', 'Passwords don’t match.']]);
  });
});

describe('phoneField', () => {
  test('names the church’s country when the number isn’t valid there', () => {
    const result = phoneField('GB').safeParse('0803 123 4567');
    expect(result.error.issues[0].message).toBe(
      'Enter a valid United Kingdom phone number, or start with + and the country code.',
    );
  });

  test('requires a number', () => {
    expect(phoneField('NG').safeParse(' ').error.issues[0].message).toBe('Enter your phone number.');
  });

  test('passes a valid number through, trimmed', () => {
    expect(phoneField('NG').parse(' 0803 123 4567 ')).toBe('0803 123 4567');
  });
});

describe('optionalPhoneField', () => {
  test('allows no number', () => {
    expect(optionalPhoneField('NG').parse('  ')).toBe('');
  });

  test('checks a number that is given', () => {
    expect(optionalPhoneField('NG').safeParse('12345').error.issues[0].message).toBe(
      'Enter a valid Nigeria phone number, or start with + and the country code.',
    );
  });
});
