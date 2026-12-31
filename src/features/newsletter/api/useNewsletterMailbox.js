import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';
import { NEWSLETTER_KEY } from './useNewsletters';

const MAILBOX_KEY = [...NEWSLETTER_KEY, 'mailbox'];

/** The mailbox newsletters leave from (ADR 0067): super admins. Never its password, only whether there is one. */
export const useNewsletterMailbox = ({ enabled }) =>
  useQuery({
    queryKey: MAILBOX_KEY,
    queryFn: ({ signal }) => apiRequest('newsletterMailbox', { signal }).then((body) => body.data),
    enabled,
  });

/** The answer is the mailbox as it now is; whether newsletters can go is asked again. */
function useMailboxMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (mailbox) => {
      queryClient.setQueryData(MAILBOX_KEY, mailbox);
      return queryClient.invalidateQueries({ queryKey: [...NEWSLETTER_KEY, 'overview'] });
    },
  });
}

/** Changes it, once a test email from it is accepted: a password only when it's a new one. */
export const useChangeNewsletterMailbox = () =>
  useMailboxMutation(async (body) => (await apiRequest('changeNewsletterMailbox', { body })).data);

/** Takes it away: newsletters wait until there's another. */
export const useRemoveNewsletterMailbox = () => useMailboxMutation(async () => (await apiRequest('removeNewsletterMailbox')).data);

/** Has the mailbox read for newsletters that came back (ADR 0069), once Hostinger says the key opens it. The key is never sent back. */
export const useSetNewsletterReportsKey = () =>
  useMailboxMutation(async (key) => (await apiRequest('setNewsletterReportsKey', { body: { key } })).data);

/** Stops reading it, and deletes the key. */
export const useRemoveNewsletterReportsKey = () => useMailboxMutation(async () => (await apiRequest('removeNewsletterReportsKey')).data);
