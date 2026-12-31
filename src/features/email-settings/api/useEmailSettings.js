import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

// How the church's email goes (phase S, ADR 0055): admins and super admins.

export const EMAIL_SETTINGS_KEY = ['email-settings'];

/** The two switches and how the rest of email is set up (OpenAPI EmailSettings). */
export const useEmailSettings = () =>
  useQuery({
    queryKey: EMAIL_SETTINGS_KEY,
    queryFn: ({ signal }) => apiRequest('emailSettings', { signal }).then((body) => body.data),
  });

/** The answer to a change is the page's settings as they now are. */
function useSettingsMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (saved) => queryClient.setQueryData(EMAIL_SETTINGS_KEY, saved),
  });
}

/** Turns a switch on or off: `{ batches }` or `{ tracking }`. The answer replaces the page's settings. */
export const useUpdateEmailSettings = () =>
  useSettingsMutation(async (changes) => (await apiRequest('updateEmailSettings', { body: changes })).data);

/** Sends a test now: `{ addresses, batch }`, answering `{ sent, batch }`. */
export const useSendTestEmail = () =>
  useMutation({
    mutationFn: async (test) => (await apiRequest('sendTestEmail', { body: test })).data,
  });

/**
 * Changes what email goes through (ADR 0059; super admins), once a test
 * email with it is accepted: `{ service, sender_address, … }`, a key only
 * when it's a new one.
 */
export const useChangeEmailConnection = () =>
  useSettingsMutation(async (connection) => (await apiRequest('changeEmailConnection', { body: connection })).data);

/** Goes back to the server's own settings, once a test email through them is accepted. */
export const useServerEmailSettings = () => useSettingsMutation(async () => (await apiRequest('useServerEmail')).data);

/**
 * Makes the key ZeptoMail signs its reports with, answering `{ key,
 * address }` this once: it isn't kept in the cache.
 */
export function useMakeReportsKey() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => (await apiRequest('makeReportsKey')).data,
    gcTime: 0,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: EMAIL_SETTINGS_KEY }),
  });
}
