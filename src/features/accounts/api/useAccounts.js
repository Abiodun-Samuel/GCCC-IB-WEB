import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';
import { isApiError } from '@/lib/api/errors';
import { fetchAllPages } from '@/lib/api/fetchAllPages';

/** Cache key part for accounts. */
export const ACCOUNTS_KEY = ['accounts'];

/** One account; waits while `id` isn't known yet (a member's page loading). */
export function useAccount(id) {
  return useQuery({
    queryKey: [...ACCOUNTS_KEY, 'detail', id],
    queryFn: ({ signal }) =>
      apiRequest('account', { params: { user: id }, signal }).then((body) => body.data),
    enabled: Boolean(id),
  });
}

/** Adds an account and emails it an invitation (admin). Resolves to the account. Members and their pages refresh (phase O). */
export function useInviteAccount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body) => (await apiRequest('createAccount', { body })).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...ACCOUNTS_KEY, 'list'] });
      queryClient.invalidateQueries({ queryKey: ['people'] });
    },
  });
}

/** After a change: show the account the API returned, and refresh the lists and the member's page (phase O). */
function useAccountChanged() {
  const queryClient = useQueryClient();
  return (account) => {
    queryClient.setQueryData([...ACCOUNTS_KEY, 'detail', account.id], account);
    queryClient.invalidateQueries({ queryKey: [...ACCOUNTS_KEY, 'list'] });
    queryClient.invalidateQueries({ queryKey: ['people'] });
  };
}

/** Edits an account (admin). Resolves to the account. */
export function useUpdateAccount(id) {
  return useMutation({
    mutationFn: async (body) =>
      (await apiRequest('updateAccount', { params: { user: id }, body })).data,
    onSuccess: useAccountChanged(),
  });
}

/** Everyone who runs the church, by name: super admins and admins, whatever their status (ADR 0059). */
export function useChurchAdmins() {
  return useQuery({
    queryKey: [...ACCOUNTS_KEY, 'list', 'runs-church'],
    queryFn: ({ signal }) => fetchAllPages('accounts', { query: { filter: { runs_church: '1' }, sort: 'name' }, signal }),
  });
}

/**
 * Active members who could be made an admin, matching `search` (name or
 * email; empty for the first ones), a page of them (`{ data, meta }`).
 */
export function useAdminCandidates(search) {
  return useQuery({
    queryKey: [...ACCOUNTS_KEY, 'list', 'could-run-church', search],
    queryFn: ({ signal }) =>
      apiRequest('searchAccounts', { body: { filter: { status: 'active', role: 'worker' }, sort: 'name', search }, signal }),
  });
}

/** Changes what someone may do (super admins): `{ id, role }`. It signs them out everywhere. Resolves to the account. */
export function useChangeRole() {
  return useMutation({
    mutationFn: async ({ id, role }) => (await apiRequest('updateAccount', { params: { user: id }, body: { role } })).data,
    onSuccess: useAccountChanged(),
  });
}

/**
 * Deactivates or reactivates an account (admin). Deactivating can say who takes its
 * open people: `body` is `{ hand_people_to }` or `{ share_people: true }`.
 * Resolves to the account. People lists refresh, since people may have moved.
 */
export function useAccountActivation(id) {
  const queryClient = useQueryClient();
  const accountChanged = useAccountChanged();

  return useMutation({
    mutationFn: async ({ active, body }) =>
      (
        await apiRequest(active ? 'reactivateAccount' : 'deactivateAccount', {
          params: { user: id },
          body,
        })
      ).data,
    onSuccess: (account) => {
      accountChanged(account);
      queryClient.invalidateQueries({ queryKey: ['people'] });
    },
    onError: (error) => {
      // "Choose who takes over their people": the page's count was out of date.
      // Reload the account so the next Deactivate asks who takes them.
      if (isApiError(error) && error.fieldErrors.hand_people_to) {
        queryClient.invalidateQueries({ queryKey: [...ACCOUNTS_KEY, 'detail', id] });
      }
    },
  });
}

/**
 * Deletes a deactivated account for good (admin, 2F item 4). The lists
 * refresh; the account itself isn't fetched again, since its page is leaving.
 */
export function useDeleteAccount(id) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => apiRequest('deleteAccount', { params: { user: id } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...ACCOUNTS_KEY, 'detail', id], refetchType: 'none' });
      queryClient.invalidateQueries({ queryKey: [...ACCOUNTS_KEY, 'list'] });
      queryClient.invalidateQueries({ queryKey: [...ACCOUNTS_KEY, 'active'] });
      // Their name on people's records now reads "Deleted member".
      queryClient.invalidateQueries({ queryKey: ['people'] });
    },
  });
}

/** Every active account by name (a church can have 200 or more), for pickers. */
export function useActiveAccounts() {
  return useQuery({
    queryKey: [...ACCOUNTS_KEY, 'active'],
    queryFn: ({ signal }) =>
      fetchAllPages('accounts', {
        query: { filter: { status: 'active' }, sort: 'name' },
        signal,
      }),
  });
}

/** Sends the set-password invitation again; the old link stops working (admin). */
export function useResendInvitation(id) {
  return useMutation({
    mutationFn: () => apiRequest('resendInvitation', { params: { user: id } }),
  });
}
