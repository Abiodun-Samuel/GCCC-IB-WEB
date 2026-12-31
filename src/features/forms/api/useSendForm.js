import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

/** Sends one of the church's forms (no sign-in). */
export const useSendForm = () => useMutation({ mutationFn: (body) => apiRequest('sendForm', { body }) });
