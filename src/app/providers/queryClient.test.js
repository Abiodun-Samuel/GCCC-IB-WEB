import { describe, expect, test } from 'vitest';
import { ApiError, NetworkError } from '@/lib/api/errors';
import { shouldRetry } from './queryClient';

describe('shouldRetry', () => {
  test('retries a failed or timed-out request and a server error, at most twice', () => {
    expect(shouldRetry(0, new NetworkError('failed'))).toBe(true);
    expect(shouldRetry(1, new NetworkError('timeout'))).toBe(true);
    expect(shouldRetry(0, new ApiError(503, {}))).toBe(true);
    expect(shouldRetry(2, new NetworkError('failed'))).toBe(false);
  });

  test('doesn’t retry an answer that won’t change, or while offline', () => {
    expect(shouldRetry(0, new ApiError(404, {}))).toBe(false);
    expect(shouldRetry(0, new NetworkError('offline'))).toBe(false);
  });
});
