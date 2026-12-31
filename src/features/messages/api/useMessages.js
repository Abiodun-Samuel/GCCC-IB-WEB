import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

// Email messages (2C item 1, ADR 0018).

export const MESSAGES_KEY = ['messages'];
const TEMPLATES_KEY = ['message-templates'];

/**
 * One page of messages: `scheduled` (soonest first) or `sent` (sending, sent
 * and cancelled; newest first). Leaders see the church's; workers their own.
 * @param {{ status: 'scheduled' | 'sent', page?: number }} params
 */
export function useMessages({ status, page }) {
  return useQuery({
    queryKey: [...MESSAGES_KEY, 'list', { status, page }],
    queryFn: ({ signal }) => apiRequest('messages', { query: { filter: { status }, page }, signal }),
    placeholderData: keepPreviousData,
  });
}

/** An email to a group can take minutes to go: its page asks how it's going this often. */
const WHILE_SENDING = 10_000;

/** One message with each person's copy; to a group (phase Q), only the counts: useMessageRecipients has its people. */
export function useMessage(id) {
  return useQuery({
    queryKey: [...MESSAGES_KEY, 'detail', id],
    queryFn: ({ signal }) => apiRequest('message', { params: { message: id }, signal }).then((body) => body.data),
    refetchInterval: (query) => (query.state.data?.status === 'sending' ? WHILE_SENDING : false),
  });
}

/**
 * Who a message went to, 20 a page (`{ data, meta }`).
 * @param {{ id: string, got?: 'yes' | 'no', page?: number, sending?: boolean }} params `got: 'no'` is only those who didn't get it
 */
export function useMessageRecipients({ id, got, page, sending = false }) {
  return useQuery({
    queryKey: [...MESSAGES_KEY, 'recipients', id, { got, page }],
    queryFn: ({ signal }) => apiRequest('messageRecipients', { params: { message: id }, query: { filter: { got }, page }, signal }),
    placeholderData: keepPreviousData,
    refetchInterval: sending ? WHILE_SENDING : false,
  });
}

/**
 * How many people an email to a group would reach, and how many it wouldn't
 * and why: `{ total, will_get, left_out }` (phase Q, ADR 0049). Asks only once
 * the group is known (a unit's, once the unit is).
 * @param {{ kind: string, unitId: string | null } | null} audience
 */
export function useAudienceCount(audience) {
  const known = audience !== null && (audience.kind !== 'unit' || Boolean(audience.unitId));
  return useQuery({
    queryKey: [...MESSAGES_KEY, 'audience', audience],
    queryFn: ({ signal }) =>
      apiRequest('messageAudience', { query: { audience: audience.kind, unit_id: audience.unitId ?? undefined }, signal }).then((body) => body.data),
    enabled: known,
  });
}

/**
 * The addresses in what someone typed (`{ text }`) or in a file (`{ file }`),
 * and who won't get an email there and why (ADR 0064). Resolves to
 * `{ emails, problems, problem_count, repeated }`; the API keeps none of it.
 */
export const useCheckEmailList = () =>
  useMutation({
    mutationFn: async ({ file, text }) => {
      if (!file) return (await apiRequest('checkEmailList', { body: { text } })).data;
      const body = new FormData();
      body.append('file', file);
      return (await apiRequest('checkEmailList', { body })).data;
    },
  });

/** Sends or schedules a message. Resolves to it, and primes its page so it opens at once. */
export function useCreateMessage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body) => (await apiRequest('createMessage', { body })).data,
    onSuccess: (message) => {
      queryClient.setQueryData([...MESSAGES_KEY, 'detail', message.id], message);
      return queryClient.invalidateQueries({ queryKey: [...MESSAGES_KEY, 'list'] });
    },
  });
}

/** Cancels a scheduled message. */
export function useCancelMessage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id) => (await apiRequest('cancelMessage', { params: { message: id } })).data,
    onSuccess: (message) => {
      queryClient.setQueryData([...MESSAGES_KEY, 'detail', message.id], message);
      return queryClient.invalidateQueries({ queryKey: [...MESSAGES_KEY, 'list'] });
    },
  });
}

/**
 * Ticks a row of a checklist by hand (round C2, spec 18.8): `{ messageId,
 * recipientId, action: 'sent' | 'skip' }`. Resolves to the message; Today,
 * the lists and the person (a message sent is a contact) refresh.
 */
export function useTickRecipient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ messageId, recipientId, action }) =>
      (
        await apiRequest(action === 'sent' ? 'markRecipientSent' : 'skipRecipient', {
          params: { message: messageId, recipient: recipientId },
        })
      ).data,
    onSuccess: (message) => {
      queryClient.setQueryData([...MESSAGES_KEY, 'detail', message.id], message);
      for (const key of [[...MESSAGES_KEY, 'list'], ['today'], ['people']]) queryClient.invalidateQueries({ queryKey: key });
    },
  });
}

/** The church's templates, by name (up to 100, all the church needs). */
export function useMessageTemplates() {
  return useQuery({
    queryKey: [...TEMPLATES_KEY],
    queryFn: ({ signal }) => apiRequest('messageTemplates', { query: { per_page: 100 }, signal }).then((body) => body.data),
  });
}

/** Saves a template: a new one without `id`, a change with it. Resolves to the template. */
export function useSaveMessageTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...body }) =>
      (id
        ? await apiRequest('updateMessageTemplate', { params: { template: id }, body })
        : await apiRequest('createMessageTemplate', { body })
      ).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...TEMPLATES_KEY] }),
  });
}

/** Puts the first-timer welcome back to the platform's default (2E, ADR 0023). */
export function useResetMessageTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id) => (await apiRequest('resetMessageTemplate', { params: { template: id } })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: TEMPLATES_KEY }),
  });
}

/** Deletes a template. */
export function useDeleteMessageTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => apiRequest('deleteMessageTemplate', { params: { template: id } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...TEMPLATES_KEY] }),
  });
}

/** What a "Stop these emails" link is about: `{ church_name, stopped }` (no sign-in). */
export function useEmailPreferences(token) {
  return useQuery({
    queryKey: ['email-preferences', token],
    queryFn: ({ signal }) => apiRequest('emailPreferences', { query: { token }, signal }).then((body) => body.data),
    enabled: Boolean(token),
    retry: false,
  });
}

/** Stops emails for the link's person. Resolves to `{ church_name, stopped }`. */
export function useStopEmails() {
  return useMutation({
    mutationFn: async (token) => (await apiRequest('stopEmails', { query: { token } })).data,
  });
}
