import { useMutation, useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

/** Asks for a reset link. The API answers 202 the same way whether or not the account exists. */
export const useForgotPassword = () => useMutation({ mutationFn: (body) => apiRequest('forgotPassword', { body }) });

/**
 * Checks an invite or reset link: `{ purpose, expires_at, church, account }`.
 * Loaded once per page (the check is rate limited and doesn't change).
 * @param {string} token
 */
export const usePasswordLink = (token) =>
  useQuery({
    queryKey: ['auth', 'password-link', token],
    queryFn: ({ signal }) => apiRequest('passwordLink', { params: { token }, signal }).then((body) => body.data),
    staleTime: Infinity,
  });

/** Sets the password with an invite or reset link (`{ token, password, password_confirmation }`). */
export const useSetPassword = () => useMutation({ mutationFn: (body) => apiRequest('setPassword', { body }) });
