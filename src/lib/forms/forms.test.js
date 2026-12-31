import { describe, expect, test, vi } from 'vitest';
import { ApiError } from '../api/errors';
import { applyServerErrors } from './forms';

const validationError = () =>
  new ApiError(422, {
    message: 'Invalid.',
    code: 'validation_failed',
    errors: {
      email: ['Taken.', 'Second.'],
      phone: ['Enter a valid phone number.'],
      secret: ['Not a form field.'],
    },
    request_id: 'R',
  });

describe('applyServerErrors', () => {
  test("puts each listed field's first message on it and focuses the first", () => {
    const setError = vi.fn();
    expect(applyServerErrors(validationError(), setError, ['email', 'phone'])).toBe(true);

    expect(setError).toHaveBeenCalledWith(
      'email',
      { type: 'server', message: 'Taken.' },
      { shouldFocus: true },
    );
    expect(setError).toHaveBeenCalledWith(
      'phone',
      { type: 'server', message: 'Enter a valid phone number.' },
      { shouldFocus: false },
    );
    expect(setError).toHaveBeenCalledTimes(2);
  });

  test('a message on one item of a list field ("user_ids.1") goes on the field', () => {
    const setError = vi.fn();
    const error = new ApiError(422, {
      message: 'Invalid.',
      code: 'validation_failed',
      errors: { 'next.user_ids.1': ['Choose someone in the Follow-up unit.'] },
      request_id: 'R',
    });

    expect(applyServerErrors(error, setError, ['next.due_on', 'next.user_ids'])).toBe(true);
    expect(setError).toHaveBeenCalledWith(
      'next.user_ids',
      { type: 'server', message: 'Choose someone in the Follow-up unit.' },
      { shouldFocus: true },
    );
  });

  test('returns false when nothing maps', () => {
    const setError = vi.fn();
    expect(applyServerErrors(validationError(), setError, ['name'])).toBe(false);
    expect(applyServerErrors(new Error('boom'), setError, ['email'])).toBe(false);
    expect(setError).not.toHaveBeenCalled();
  });
});
