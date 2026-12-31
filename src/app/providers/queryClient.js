import { QueryClient } from '@tanstack/react-query';
import { ApiError, NetworkError } from '@/lib/api/errors';

/**
 * Retry only what retrying can fix: a failed or timed-out request and server
 * errors, at most twice. A 4xx answer won't change by asking again, and
 * offline the page says so at once (queries refetch when the device is back).
 * @param {number} failureCount
 * @param {unknown} error
 */
export const shouldRetry = (failureCount, error) =>
  failureCount < 2 &&
  ((error instanceof NetworkError && error.reason !== 'offline') ||
    (error instanceof ApiError && error.status >= 500));

/**
 * The app's TanStack Query client.
 *
 * networkMode 'always': requests run even when the browser says it's offline,
 * so the API client's "You're offline" error reaches the page. TanStack's
 * default would pause them, leaving a skeleton or spinner forever.
 * @param {{ retry?: false }} [options] tests pass `{ retry: false }`
 */
export const createQueryClient = ({ retry } = {}) =>
  new QueryClient({
    defaultOptions: {
      queries: {
        networkMode: 'always',
        retry: retry === false ? false : shouldRetry,
        staleTime: 30 * 1000,
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
      },
      mutations: { networkMode: 'always', retry: false },
    },
  });
