import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ACCOUNTS_KEY } from '@/features/accounts';
import { apiRequest } from '@/lib/api/client';

const LIST_KEY = ['join-requests'];
const LINK_KEY = ['join-link'];

/** One page of people waiting for approval (`{ data, meta }`). */
export function useJoinRequests(page) {
  return useQuery({
    queryKey: [...LIST_KEY, { page }],
    queryFn: ({ signal }) => apiRequest('joinRequests', { query: { page }, signal }),
    placeholderData: keepPreviousData,
  });
}

/** Once someone is approved or declined: take them off the list now, then refresh the lists. */
function useLeftTheList() {
  const queryClient = useQueryClient();
  return (id) => {
    queryClient.setQueriesData({ queryKey: [...LIST_KEY] }, (page) =>
      page ? { ...page, data: page.data.filter((person) => person.id !== id) } : page,
    );
    queryClient.invalidateQueries({ queryKey: [...LIST_KEY] });
    queryClient.invalidateQueries({ queryKey: [...ACCOUNTS_KEY] });
  };
}

/** Approves someone (`{ id, role }`); the admin's (ADR 0022). */
export function useApproveJoinRequest() {
  const leftTheList = useLeftTheList();
  return useMutation({
    mutationFn: ({ id, role }) => apiRequest('approveJoinRequest', { params: { user: id }, body: { role } }),
    onSuccess: (_, { id }) => leftTheList(id),
  });
}

/** Declines someone: `{ id, reason }` (reason may be null). Their pending account is deleted and they're emailed. */
export function useRejectJoinRequest() {
  const leftTheList = useLeftTheList();
  return useMutation({
    mutationFn: ({ id, reason }) =>
      apiRequest('rejectJoinRequest', { params: { user: id }, body: { reason } }),
    onSuccess: (_, { id }) => leftTheList(id),
  });
}

/** The query for the church's join link, shared by the hook and by one-off fetches. */
export const joinLinkQuery = () => ({
  queryKey: [...LINK_KEY],
  queryFn: ({ signal }) => apiRequest('joinLink', { signal }).then((body) => body.data),
});

/** The church's join link (`{ url, replaced_at }`). */
export function useJoinLink() {
  return useQuery(joinLinkQuery());
}

/** Replaces the join link (admin); the old one stops working at once. */
export function useReplaceJoinLink() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => (await apiRequest('replaceJoinLink')).data,
    onSuccess: (link) => queryClient.setQueryData([...LINK_KEY], link),
  });
}
