import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

/**
 * The signed-in member's Today list (round 3A): their overdue bookings,
 * today's and tomorrow's visits, by the church's date. Recording or booking
 * anything refreshes it (the 'today' key).
 */
export function useToday() {
  return useQuery({
    queryKey: ['today'],
    queryFn: ({ signal }) => apiRequest('today', { signal }).then((body) => body.data),
    // Fresh each time Home opens, like the counts: the day moves on.
    staleTime: 0,
  });
}
