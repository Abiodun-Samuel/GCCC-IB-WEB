import { describe, expect, test } from 'vitest';
import { errorMessage } from './errorMessage';
import { ApiError, NetworkError } from './errors';

describe('errorMessage', () => {
  test('uses the API’s message, which is written to be shown', () => {
    expect(
      errorMessage(
        new ApiError(403, { message: 'This church’s account is paused.', code: 'church_deactivated' }),
      ),
    ).toBe('This church’s account is paused.');
  });

  test('a 429 says when to try again, from Retry-After', () => {
    const tooMany = (retryAfter) =>
      errorMessage(new ApiError(429, { message: 'Too many attempts.' }, { retryAfter }));

    expect(tooMany(120)).toBe('Too many attempts. Try again in 2 minutes.');
    expect(tooMany(30)).toBe('Too many attempts. Try again in 1 minute.');
    expect(tooMany(null)).toBe('Too many attempts. Wait a few minutes, then try again.');
  });

  test('a network error explains itself', () => {
    expect(errorMessage(new NetworkError('timeout'))).toBe('The server took too long to answer. Try again.');
  });

  test('anything else is "Something went wrong." and never the raw message', () => {
    expect(errorMessage(new Error('TypeError: x is undefined'))).toBe('Something went wrong.');
    expect(errorMessage(undefined)).toBe('Something went wrong.');
  });
});
