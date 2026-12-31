import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';
import { DEFAULT_STATUSES, statusWords } from '../utils/statuses';

/** Cache key part for the church's follow-up statuses (phase M). */
export const FOLLOW_UP_STATUSES_KEY = ['follow-up-statuses'];

/** The church's journey stages and stop reasons; they change rarely, so half an hour old is fine. */
export const useFollowUpStatuses = () =>
  useQuery({
    queryKey: FOLLOW_UP_STATUSES_KEY,
    queryFn: ({ signal }) => apiRequest('followUpStatuses', { signal }).then((body) => body.data),
    staleTime: 30 * 60_000,
  });

/**
 * The church's words for its statuses (see `statusWords`), with a new
 * church's words until they load or if they can't.
 */
export function useStatusWords() {
  const { data } = useFollowUpStatuses();
  return statusWords(data ?? DEFAULT_STATUSES);
}
