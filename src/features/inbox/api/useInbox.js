import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';
import { nextPage } from '@/lib/api/queries';

/** Every inbox query starts with this key; a change to any conversation refreshes them all. */
export const INBOX_KEY = ['inbox'];

/** How often the menu's count and the list are asked for while the tab is visible (phase M). */
const LIST_POLL_MS = 60_000;
/** How often an open conversation is asked for (no WebSocket server on the planned hosting). */
const THREAD_POLL_MS = 10_000;

const listKey = [...INBOX_KEY, 'list'];
const unreadKey = [...INBOX_KEY, 'unread-count'];
const conversationKey = (id) => [...INBOX_KEY, 'conversation', id];

/**
 * How many of the signed-in account's conversations hold a message they
 * haven't read (muted ones aren't counted), for the menu's badge. Asked
 * every minute; TanStack Query pauses the interval in a hidden tab.
 */
export function useInboxUnreadCount() {
  return useQuery({
    queryKey: unreadKey,
    queryFn: ({ signal }) => apiRequest('inboxUnreadCount', { signal }).then((body) => body.data.count),
    refetchInterval: LIST_POLL_MS,
    staleTime: LIST_POLL_MS / 2,
  });
}

/**
 * The account's conversations, newest message first, 20 a page, more on
 * request. The inbox or the archived ones, optionally searched by name or title.
 * @param {{ filter: 'inbox' | 'archived', search: string }} options
 */
export function useConversations({ filter, search }) {
  return useInfiniteQuery({
    queryKey: [...listKey, filter, search],
    queryFn: ({ pageParam, signal }) =>
      apiRequest('conversations', { query: { filter, search: search || undefined, page: pageParam }, signal }),
    initialPageParam: 1,
    getNextPageParam: nextPage,
    placeholderData: keepPreviousData,
    refetchInterval: LIST_POLL_MS,
  });
}

/** The loaded pages as one conversation: the newest page's details, and every message, oldest first. */
const asOneConversation = ({ pages }) => ({
  conversation: pages[0].data,
  messages: pages.toReversed().flatMap((page) => page.data.messages),
});

/**
 * One conversation: its people, the account's own choices and its
 * messages, 30 a page, newest last; older pages on request. Asked again
 * every 10 seconds while it's open. Its data is `{ conversation, messages }`.
 * @param {string} id
 */
export function useConversation(id) {
  return useInfiniteQuery({
    queryKey: conversationKey(id),
    queryFn: ({ pageParam, signal }) =>
      apiRequest('conversation', { params: { conversation: id }, query: { cursor: pageParam ?? undefined }, signal }),
    initialPageParam: null,
    getNextPageParam: (last) => last.meta.next_cursor ?? undefined,
    select: asOneConversation,
    refetchInterval: THREAD_POLL_MS,
  });
}

/**
 * Who the account may message, by name: the first 20 found.
 * @param {string} search
 */
export function usePeopleToMessage(search) {
  return useQuery({
    queryKey: [...INBOX_KEY, 'people', search],
    queryFn: ({ signal }) =>
      apiRequest('peopleToMessage', { query: { search: search || undefined }, signal }).then((body) => body.data),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

/** Starts a conversation with its first message; resolves to the conversation. */
export function useStartConversation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body) => apiRequest('startConversation', { body }).then((response) => response.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: INBOX_KEY }),
  });
}

/**
 * Sends a message: it's added to the open conversation at once, and the list
 * is asked for again. An answer about the conversation asked for before the
 * message was saved wouldn't hold it, so it's dropped; the next poll does.
 * @param {string} conversationId
 */
export function useSendMessage(conversationId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body) =>
      apiRequest('sendConversationMessage', { params: { conversation: conversationId }, body: { body } }).then(
        (response) => response.data,
      ),
    onSuccess: async (message) => {
      await queryClient.cancelQueries({ queryKey: conversationKey(conversationId) });
      queryClient.setQueryData(conversationKey(conversationId), (data) => {
        if (!data) return data;
        const [newest, ...older] = data.pages;
        const messages = [...newest.data.messages.filter((each) => each.id !== message.id), message];
        return { ...data, pages: [{ ...newest, data: { ...newest.data, messages } }, ...older] };
      });
      queryClient.invalidateQueries({ queryKey: listKey });
    },
  });
}

/**
 * Changes or deletes one of the account's own messages.
 * @param {string} conversationId
 */
export function useChangeMessage(conversationId) {
  const queryClient = useQueryClient();
  const params = (messageId) => ({ conversation: conversationId, message: messageId });

  return useMutation({
    mutationFn: ({ messageId, body }) =>
      body === null
        ? apiRequest('deleteConversationMessage', { params: params(messageId) })
        : apiRequest('editConversationMessage', { params: params(messageId), body: { body } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: INBOX_KEY }),
  });
}

/**
 * Marks the conversation read: the menu's count, the list and the bell are
 * asked for again (reading it marks its bell entry read too).
 * @param {string} conversationId
 */
export function useMarkConversationRead(conversationId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => apiRequest('readConversation', { params: { conversation: conversationId } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: unreadKey });
      queryClient.invalidateQueries({ queryKey: listKey });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

const CHOICES = {
  archive: 'archiveConversation',
  unarchive: 'unarchiveConversation',
  mute: 'muteConversation',
  leave: 'leaveConversation',
};

/**
 * The account's own choices about a conversation: archive, unarchive, mute
 * (with `{ muted }`) and leave. A conversation just left isn't asked for again.
 * @param {string} conversationId
 */
export function useConversationChoice(conversationId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ choice, body }) => apiRequest(CHOICES[choice], { params: { conversation: conversationId }, body }),
    onSuccess: (_, { choice }) => {
      queryClient.invalidateQueries({ queryKey: listKey });
      queryClient.invalidateQueries({ queryKey: unreadKey });
      if (choice !== 'leave') queryClient.invalidateQueries({ queryKey: conversationKey(conversationId) });
    },
  });
}
