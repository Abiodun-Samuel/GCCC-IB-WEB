import { useMutation, useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

/** The church's public first-timer form: `{ church, questions }` (no sign-in). */
export const useFirstTimerForm = () =>
  useQuery({
    queryKey: ['first-timer-form'],
    queryFn: ({ signal }) => apiRequest('firstTimerForm', { signal }).then((body) => body.data),
    staleTime: Infinity,
  });

/** Sends the form. The answer is the same whatever happened, by design. */
export const useSendFirstTimerForm = () =>
  useMutation({ mutationFn: (body) => apiRequest('submitFirstTimerForm', { body }) });
