import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

// The kinds of email an account gets (phase E, spec 11): their own account only.

const EMAIL_CHOICES_KEY = ['me', 'email-choices'];

/** Each kind of email with whether it's on (`[{ category, label, description, on }]`). */
export function useEmailChoices() {
  return useQuery({
    queryKey: EMAIL_CHOICES_KEY,
    queryFn: ({ signal }) => apiRequest('emailChoices', { signal }).then((body) => body.data),
  });
}

/** Saves which kinds are off (a list of categories); the answer is the new choices. */
export function useSaveEmailChoices() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (off) => (await apiRequest('saveEmailChoices', { body: { off } })).data,
    onSuccess: (choices) => queryClient.setQueryData(EMAIL_CHOICES_KEY, choices),
  });
}
