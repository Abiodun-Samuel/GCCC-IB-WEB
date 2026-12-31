import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';
import { fetchAllPages } from '@/lib/api/fetchAllPages';
import { PEOPLE_KEY } from './usePeople';

/**
 * After anything is recorded or booked for a person (round 3A): their page,
 * their timeline, their bookings and the lists (their journey may have moved).
 */
export function usePersonActivityChanged(personId) {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: [...PEOPLE_KEY] });
    queryClient.invalidateQueries({ queryKey: ['bookings'] });
    queryClient.invalidateQueries({ queryKey: ['today'] });
    return personId;
  };
}

/**
 * Records what happened (`{ kind, outcome, notes?, booking_id? }`, round 3A).
 * Resolves to the activity.
 * @param {string} personId
 */
export function useRecordContact(personId) {
  const changed = usePersonActivityChanged(personId);

  return useMutation({
    mutationFn: async (body) =>
      (await apiRequest('recordContact', { params: { person: personId }, body })).data,
    onSuccess: changed,
  });
}

/**
 * A person's open bookings, soonest first (round 3A).
 * @param {string} personId
 */
export function usePersonBookings(personId) {
  return useQuery({
    queryKey: ['bookings', 'person', personId],
    queryFn: ({ signal }) => fetchAllPages('personBookings', { params: { person: personId }, signal }),
  });
}

/**
 * Books a call or visit (`{ kind, due_on, due_time, user_ids }`). Resolves to the booking.
 * @param {string} personId
 */
export function useBookActivity(personId) {
  const changed = usePersonActivityChanged(personId);

  return useMutation({
    mutationFn: async (body) =>
      (await apiRequest('bookActivity', { params: { person: personId }, body })).data,
    onSuccess: changed,
  });
}

/**
 * Moves a booking (`{ id, due_on, due_time, user_ids, reason }`). Resolves to the booking.
 * @param {string} personId whose booking it is, so their page refreshes
 */
export function useMoveBooking(personId) {
  const changed = usePersonActivityChanged(personId);

  return useMutation({
    mutationFn: async ({ id, ...body }) =>
      (await apiRequest('moveBooking', { params: { activity: id }, body })).data,
    onSuccess: changed,
  });
}

/**
 * Cancels a booking (`{ id, reason }`).
 * @param {string} personId whose booking it is, so their page refreshes
 */
export function useCancelBooking(personId) {
  const changed = usePersonActivityChanged(personId);

  return useMutation({
    mutationFn: ({ id, reason }) =>
      apiRequest('cancelBooking', { params: { activity: id }, body: { reason } }),
    onSuccess: changed,
  });
}
