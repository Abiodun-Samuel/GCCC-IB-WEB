import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

/**
 * One page of the activity log (`{ data, meta }`), newest first. Fetched
 * again on every visit, as almost anything anyone does adds to it.
 * @param {{ group?: string, from?: string, to?: string, page: number }} params `from` and `to` are the church's days ('YYYY-MM-DD')
 */
export function useActivityLog({ group, from, to, page }) {
  return useQuery({
    queryKey: ['activity-log', { group, from, to, page }],
    queryFn: ({ signal }) => apiRequest('auditEvents', { query: { filter: { group, from, to }, page }, signal }),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}
