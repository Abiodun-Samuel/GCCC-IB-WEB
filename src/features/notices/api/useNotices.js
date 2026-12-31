import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

// Who gets each church-wide notice (round C2, spec 18.4): admins and super admins.

export const NOTICES_KEY = ['notices'];

/** Every notice with who gets it, in page order (OpenAPI Notice[]). */
export const useNotices = () =>
  useQuery({
    queryKey: NOTICES_KEY,
    queryFn: ({ signal }) => apiRequest('notices', { signal }).then((body) => body.data),
  });

/**
 * Chooses who gets a notice: `{ notice, recipients }`. The saved notice
 * replaces its row in the list.
 */
export function useSetNoticeRecipients() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ notice, recipients }) =>
      (await apiRequest('setNoticeRecipients', { params: { notice }, body: { recipients } })).data,
    onSuccess: (saved) =>
      queryClient.setQueryData(NOTICES_KEY, (notices) =>
        notices?.map((notice) => (notice.notice === saved.notice ? saved : notice)),
      ),
  });
}

export const AUTOMATIONS_KEY = ['automations'];

/** How each automatic message goes, in page order (OpenAPI Automation[], round C2, spec 18.7). */
export const useAutomations = () =>
  useQuery({
    queryKey: AUTOMATIONS_KEY,
    queryFn: ({ signal }) => apiRequest('automations', { signal }).then((body) => body.data),
  });

/**
 * Sets how an automatic message goes: `{ automation, email, by_hand, send_at? }`.
 * The saved one replaces its row in the list.
 */
export function useSetAutomation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ automation, ...body }) =>
      (await apiRequest('setAutomation', { params: { automation }, body })).data,
    onSuccess: (saved) =>
      queryClient.setQueryData(AUTOMATIONS_KEY, (automations) =>
        automations?.map((automation) => (automation.automation === saved.automation ? saved : automation)),
      ),
  });
}

/** Active Glory Team accounts whose name or email has `search`, for choosing who gets a notice; nothing until searched. */
export const useGloryTeamSearch = (search) =>
  useQuery({
    queryKey: ['accounts', 'glory-team-search', search],
    queryFn: ({ signal }) =>
      apiRequest('searchAccounts', {
        body: { filter: { glory_team: '1', status: 'active' }, search, per_page: 10 },
        signal,
      }).then((body) => body.data),
    enabled: search !== '',
  });
