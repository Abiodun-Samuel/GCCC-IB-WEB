import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

/**
 * The counts on the church's home page. Admins and Follow-up leaders only:
 * the API answers 403 to others, and their Home never renders this.
 */
export function useChurchSummary() {
  return useQuery({
    queryKey: ['summary'],
    queryFn: ({ signal }) => apiRequest('churchSummary', { signal }).then((body) => body.data),
    // Fetched afresh each time Home opens (it's one cheap request), so the
    // counts agree with what was just changed elsewhere.
    staleTime: 0,
  });
}
