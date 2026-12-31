import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

/** The periods on offer, in weeks, and the default (the API's). */
export const PERIODS = Object.freeze([4, 12, 26, 52]);
export const DEFAULT_WEEKS = 12;

/**
 * Every chart's numbers for the last `weeks` weeks (OpenAPI GET /analytics).
 * The last period's numbers stay on screen while the next ones load.
 * @param {number} weeks
 */
export function useAnalytics(weeks) {
  return useQuery({
    queryKey: ['analytics', weeks],
    queryFn: ({ signal }) => apiRequest('analytics', { query: { weeks }, signal }).then((body) => body.data),
    placeholderData: keepPreviousData,
  });
}
