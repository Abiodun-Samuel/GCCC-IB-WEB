import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

// The church's emails to the signed-in person, on or off (phase Q): the way back after "Stop these emails".

const CHURCH_EMAILS_KEY = ['me', 'church-emails'];

/** Whether they get the church's emails, and since when not (`{ on, stopped_at }`). */
export function useChurchEmails() {
  return useQuery({
    queryKey: CHURCH_EMAILS_KEY,
    queryFn: ({ signal }) => apiRequest('churchEmails', { signal }).then((body) => body.data),
  });
}

/** Turns them on or off; the answer is how it is now. */
export function useSaveChurchEmails() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (on) => (await apiRequest('saveChurchEmails', { body: { on } })).data,
    onSuccess: (choice) => queryClient.setQueryData(CHURCH_EMAILS_KEY, choice),
  });
}
