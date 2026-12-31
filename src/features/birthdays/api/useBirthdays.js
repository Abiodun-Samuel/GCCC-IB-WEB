import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

/** Cache key part for birthdays and personal birthday emails. */
export const BIRTHDAYS_KEY = ['birthdays'];
const LISTS_KEY = [...BIRTHDAYS_KEY, 'list'];
const messageKey = (personId) => [...BIRTHDAYS_KEY, 'message', personId];

/**
 * One page of the birthdays among the people the viewer may email, by day,
 * each with the email it gets (`meta` adds `greeting_on` and `send_time`).
 * While a filter or page loads the rows stay; other days start afresh, so
 * one month's birthdays never show under another's name.
 * @param {{ month?: string, when?: string, filter: { membership?: string, unit?: string, assigned_to?: string, email?: string }, search?: string, page?: number }} asked
 *   a `month` ('YYYY-MM') or `when` ('today', 'next_7_days', 'next_30_days'), not both
 */
export function useBirthdays({ month, when, filter, search, page }) {
  const days = when ?? month;
  return useQuery({
    queryKey: [...LISTS_KEY, days, { filter, search, page }],
    queryFn: ({ signal }) => apiRequest('searchBirthdays', { body: { month, when, filter, search, page }, signal }),
    placeholderData: (previous, query) => (query?.queryKey[LISTS_KEY.length] === days ? previous : undefined),
  });
}

/**
 * One page of the personal birthday emails that stand one way, whatever the
 * month (`meta` adds `greeting_on`).
 * @param {{ filter: { state: 'waiting' | 'sent' | 'not_sent', membership?: string }, search?: string, page?: number }} asked
 */
export const usePersonalEmails = ({ filter, search, page }) =>
  useQuery({
    queryKey: [...LISTS_KEY, 'personal', { filter, search, page }],
    queryFn: ({ signal }) => apiRequest('searchBirthdayMessages', { body: { filter, search, page }, signal }),
    placeholderData: keepPreviousData,
  });

/** How many personal birthday emails wait for their day, whatever the month: the Personal emails tab's number (ADR 0061). */
export const useWaitingPersonalEmails = () =>
  useQuery({
    queryKey: [...LISTS_KEY, 'personal', 'waiting-count'],
    queryFn: ({ signal }) => apiRequest('searchBirthdayMessages', { body: { filter: { state: 'waiting' }, per_page: 1 }, signal }),
    select: (page) => page.meta.total,
  });

/**
 * The last personal birthday email written for a person, waiting, sent or
 * not (`{ data: email | null, meta: { next_birthday, send_time, greeting_on } }`).
 * @param {string} personId
 */
export const useBirthdayMessage = (personId) =>
  useQuery({
    queryKey: messageKey(personId),
    queryFn: ({ signal }) => apiRequest('birthdayMessage', { params: { person: personId }, signal }),
  });

/** Writes or rewrites a person's personal birthday email. Resolves to the answer, as useBirthdayMessage's. */
export function useSaveBirthdayMessage(personId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body) => apiRequest('saveBirthdayMessage', { params: { person: personId }, body }),
    onSuccess: (answer) => {
      queryClient.setQueryData(messageKey(personId), answer);
      return queryClient.invalidateQueries({ queryKey: LISTS_KEY });
    },
  });
}

/** Deletes a personal birthday email that hasn't gone (by the person's id), so the general greeting goes again. */
export function useDeleteBirthdayMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (personId) => apiRequest('deleteBirthdayMessage', { params: { person: personId } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: BIRTHDAYS_KEY }),
  });
}
