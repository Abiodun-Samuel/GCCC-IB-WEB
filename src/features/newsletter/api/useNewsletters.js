import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

// Newsletters (ADR 0067): admins and super admins.

/** Everything about the newsletter in the cache: its lists, numbers and mailbox. */
export const NEWSLETTER_KEY = ['newsletter'];
const detailKey = (id) => [...NEWSLETTER_KEY, 'detail', id];
const audienceKey = (audience) => [...NEWSLETTER_KEY, 'audience', audience];
const countAudience = (audience, signal) => apiRequest('newsletterAudience', { query: audience, signal }).then((body) => body.data);

/** One going out can take days, but moves every minute: its page asks how it's going this often. */
const WHILE_SENDING = 10_000;

/** How many are on the list, who joined and left each month, and whether newsletters can go. */
export const useNewsletterOverview = () =>
  useQuery({
    queryKey: [...NEWSLETTER_KEY, 'overview'],
    queryFn: ({ signal }) => apiRequest('newsletterOverview', { signal }).then((body) => body.data),
  });

/**
 * One page of newsletters, newest first.
 * @param {{ status?: 'draft' | 'scheduled' | 'sent', page?: number }} params `sent` is also those going out and stopped
 */
export const useNewsletters = ({ status, page }) =>
  useQuery({
    queryKey: [...NEWSLETTER_KEY, 'list', { status, page }],
    queryFn: ({ signal }) => apiRequest('newsletters', { query: { filter: { status }, page }, signal }),
    placeholderData: keepPreviousData,
  });

/**
 * How many a newsletter to these groups and units would reach, and how many
 * it wouldn't and why: `{ total, will_get, left_out }` (ADR 0069). Asks only
 * once something is chosen; always afresh, as people join and leave.
 * @param {{ groups: string[], unit_ids: string[] }} audience
 */
export const useNewsletterAudience = (audience) =>
  useQuery({
    queryKey: audienceKey(audience),
    queryFn: ({ signal }) => countAudience(audience, signal),
    enabled: audience.groups.length + audience.unit_ids.length > 0,
    staleTime: 0,
  });

/**
 * Counts them once more as Send is pressed, and shows that number too. On its
 * own, so choosing another group meanwhile can't cancel it.
 */
export function useRecountAudience() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (audience) => countAudience(audience),
    onSuccess: (count, audience) => queryClient.setQueryData(audienceKey(audience), count),
  });
}

/** One newsletter, with its words. */
export const useNewsletter = (id) =>
  useQuery({
    queryKey: detailKey(id),
    queryFn: ({ signal }) => apiRequest('newsletter', { params: { newsletter: id }, signal }).then((body) => body.data),
    refetchInterval: (query) => (query.state.data?.status === 'sending' ? WHILE_SENDING : false),
  });

/** A change that answers the newsletter as it now is: its page has it at once, and the lists and numbers refresh. */
function useNewsletterMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (newsletter) => {
      queryClient.setQueryData(detailKey(newsletter.id), newsletter);
      return refreshRest(queryClient);
    },
  });
}

/** Everything but the newsletters' own pages, which hold what's being written. */
const refreshRest = (queryClient) =>
  Promise.all(['list', 'overview'].map((part) => queryClient.invalidateQueries({ queryKey: [...NEWSLETTER_KEY, part] })));

/** Saves a draft: `{ id?, subject, body_html, audience: { groups, unit_ids } }`, a new one without an id. */
export const useSaveNewsletter = () =>
  useNewsletterMutation(async ({ id, ...body }) =>
    id
      ? (await apiRequest('updateNewsletter', { params: { newsletter: id }, body })).data
      : (await apiRequest('createNewsletter', { body })).data,
  );

/** Sends a draft: `{ id, send_at }`, null for now. */
export const useSendNewsletter = () =>
  useNewsletterMutation(async ({ id, ...body }) => (await apiRequest('sendNewsletter', { params: { newsletter: id }, body })).data);

/** Takes a scheduled one back to a draft, or stops one going out. */
export const useCancelNewsletter = () =>
  useNewsletterMutation(async (id) => (await apiRequest('cancelNewsletter', { params: { newsletter: id } })).data);

/** Tries the copies that failed again. */
export const useRetryNewsletter = () =>
  useNewsletterMutation(async (id) => (await apiRequest('retryNewsletter', { params: { newsletter: id } })).data);

/** Starts a new draft from one's subject, words and who it's for. Resolves to the draft. */
export const useDuplicateNewsletter = () =>
  useNewsletterMutation(async (id) => (await apiRequest('duplicateNewsletter', { params: { newsletter: id } })).data);

/** Sends whoever asks a test of a saved newsletter. Resolves to `{ sent_to }`. */
export const useTestNewsletter = () =>
  useMutation({ mutationFn: async (id) => (await apiRequest('testNewsletter', { params: { newsletter: id } })).data });

/** Deletes a draft. */
export function useDeleteNewsletter() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => apiRequest('deleteNewsletter', { params: { newsletter: id } }),
    onSuccess: () => refreshRest(queryClient),
  });
}
