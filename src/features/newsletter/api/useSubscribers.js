import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiDownload, apiRequest } from '@/lib/api/client';
import { saveFile } from '@/lib/files/saveFile';
import { BOUNCED } from '../utils/labels';
import { NEWSLETTER_KEY } from './useNewsletters';

/** The list's filter as the API takes it: where someone is, or whose address doesn't work (ADR 0069). */
const filterOf = (status, on) => (status === BOUNCED ? { bounced: on } : { status });

/**
 * One page of the newsletter's subscribers (`{ data, meta }`). Always a POST
 * to newsletter-subscribers/search, so a searched address never goes in a URL.
 * @param {{ status?: 'subscribed' | 'pending' | 'unsubscribed' | 'bounced', search?: string, page: number }} params
 */
export const useSubscribers = ({ status, search, page }) =>
  useQuery({
    queryKey: [...NEWSLETTER_KEY, 'subscribers', { status, search, page }],
    queryFn: ({ signal }) => apiRequest('searchSubscribers', { body: { filter: filterOf(status, true), search: search || null, page }, signal }),
    placeholderData: keepPreviousData,
  });

/** A change to who's on the list: the list and the numbers refresh. */
function useSubscribersMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all(['subscribers', 'overview'].map((part) => queryClient.invalidateQueries({ queryKey: [...NEWSLETTER_KEY, part] }))),
  });
}

/** Adds people who agreed: `{ emails: [{ email, first_name }], consent }`. Resolves to how many of each came of it. */
export const useAddSubscribers = () => useSubscribersMutation(async (body) => (await apiRequest('addSubscribers', { body })).data);

/** Puts one's details right: `{ id, first_name, email?, same_person? }`, an address only when it's a new one (ADR 0069). */
export const useChangeSubscriber = () =>
  useSubscribersMutation(async ({ id, ...body }) => (await apiRequest('changeSubscriber', { params: { subscriber: id }, body })).data);

/** Lets emails go to one's address again after it bounced for good (by id). */
export const useRetrySubscriberAddress = () =>
  useSubscribersMutation(async (id) => (await apiRequest('retrySubscriberAddress', { params: { subscriber: id } })).data);

/** Unsubscribes people: `{ ids }`. Resolves to `{ updated }`. */
export const useUnsubscribeSubscribers = () => useSubscribersMutation(async (body) => (await apiRequest('unsubscribeSubscribers', { body })).data);

/** Deletes people from the list for good: `{ ids }`. Resolves to `{ deleted }`. */
export const useDeleteSubscribers = () => useSubscribersMutation(async (body) => (await apiRequest('deleteSubscribers', { body })).data);

/** Downloads the list, all of it or by status, as a spreadsheet. */
export const useExportSubscribers = () =>
  useMutation({
    mutationFn: async (status) => saveFile(await apiDownload('exportSubscribers', { query: { filter: filterOf(status, 1) } }), 'Newsletter subscribers.xlsx'),
  });
