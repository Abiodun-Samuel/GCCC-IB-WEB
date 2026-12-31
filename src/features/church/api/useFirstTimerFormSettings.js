import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

const KEY = ['church', 'first-timer-form'];

/** The first-timer form's link, questions and QR grid (admin): `{ url, city, questions, qr: { size, rows } }`. */
export const useFirstTimerFormSettings = () =>
  useQuery({
    queryKey: KEY,
    queryFn: ({ signal }) => apiRequest('firstTimerFormSettings', { signal }).then((body) => body.data),
  });

/** Saves the form's whole layout (`{ questions: [...] }`, ADR 0020). Resolves to the settings. */
export function useUpdateFirstTimerFormSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body) => (await apiRequest('updateFirstTimerFormSettings', { body })).data,
    onSuccess: (settings) => queryClient.setQueryData(KEY, settings),
  });
}
