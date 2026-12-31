import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';
import { PEOPLE_KEY } from './usePeople';

/**
 * A first timer's welcome (2E, ADR 0023): where it stands, who sent it, the
 * words to send by WhatsApp, and what the viewer can do now.
 */
export function useWelcome(personId) {
  return useQuery({
    queryKey: [...PEOPLE_KEY, 'welcome', personId],
    queryFn: async ({ signal }) =>
      (await apiRequest('personWelcome', { params: { person: personId }, signal })).data,
  });
}

/**
 * Sends first timers their welcome email as it is (`mutate(ids)`, ADR 0061).
 * Resolves to `{ sending: { id, name }[], skipped: { id, name, why }[] }`;
 * everything about them is then fetched again.
 */
export function useSendWelcomeEmails() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids) => (await apiRequest('sendWelcomeEmails', { body: { person_ids: ids } })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PEOPLE_KEY }),
  });
}

/**
 * Says the welcome went by WhatsApp. Afterwards the welcome, the person,
 * their timeline and the lists are fetched again.
 */
export function useSendWelcome(personId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => apiRequest('welcomePerson', { params: { person: personId }, body: { channel: 'whatsapp' } }),
    onSuccess: () => {
      for (const part of [['welcome', personId], ['detail', personId], ['timeline', personId], ['list']]) {
        queryClient.invalidateQueries({ queryKey: [...PEOPLE_KEY, ...part] });
      }
    },
  });
}
