import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

/** How often the bell asks for its count while the tab is visible (the design's section 10). */
const POLL_MS = 60_000;

const KEY = ['notifications'];

/**
 * How many of the signed-in account's notifications are unread (round 3A).
 * Asked every minute while the tab is visible; TanStack Query pauses the
 * interval in a hidden tab.
 */
export function useUnreadCount() {
  return useQuery({
    queryKey: [...KEY, 'unread-count'],
    queryFn: ({ signal }) => apiRequest('unreadNotifications', { signal }).then((body) => body.data.count),
    refetchInterval: POLL_MS,
    staleTime: POLL_MS / 2,
  });
}

/**
 * The latest 20 notifications, newest first, each in words with where it
 * goes. Only asked for while the bell is open, and afresh each time.
 * @param {{ enabled: boolean }} options
 */
export function useNotifications({ enabled }) {
  return useQuery({
    queryKey: [...KEY, 'latest'],
    queryFn: ({ signal }) => apiRequest('notifications', { signal }).then((body) => body.data),
    enabled,
    staleTime: 0,
  });
}

/**
 * One page of the Notifications page's list (`{ data, meta }`, phase Q).
 * @param {{ state?: 'unread', group?: string, page?: number }} query
 */
export function useNotificationList(query) {
  return useQuery({
    queryKey: [...KEY, 'list', query],
    queryFn: ({ signal }) => apiRequest('notifications', { query, signal }),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}

/** A change to some or all of them; after it, the lists and the count again. */
function useChange(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }) });
}

/** Marks some read (a list of ids). */
export const useMarkRead = () => useChange((ids) => apiRequest('readNotifications', { body: { ids } }));

/** Marks some unread again (a list of ids). */
export const useMarkUnread = () => useChange((ids) => apiRequest('unreadNotificationsAgain', { body: { ids } }));

/** Marks all the account's notifications read. */
export const useMarkAllRead = () => useChange(() => apiRequest('readAllNotifications'));

/** Deletes some for good (a list of ids). */
export const useDeleteNotifications = () => useChange((ids) => apiRequest('deleteNotifications', { body: { ids } }));

/** Deletes all that were read, on every page. */
export const useDeleteReadNotifications = () => useChange(() => apiRequest('deleteReadNotifications'));
