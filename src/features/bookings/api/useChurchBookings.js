import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

/**
 * One page of the church's open bookings (round 3A), overdue, today's or
 * upcoming. Leaders and admins only: the API answers 403 to others. Booking,
 * moving or recording anything refreshes it (the 'bookings' key).
 * @param {{ when: 'overdue' | 'today' | 'upcoming', page: number }} options
 */
export function useChurchBookings({ when, page }) {
  return useQuery({
    queryKey: ['bookings', 'church', { when, page }],
    queryFn: ({ signal }) => apiRequest('churchBookings', { query: { filter: { when }, page }, signal }),
    placeholderData: keepPreviousData,
  });
}
