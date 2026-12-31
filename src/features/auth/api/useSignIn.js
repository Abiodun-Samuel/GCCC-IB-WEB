import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

/**
 * Sign-in step 1. Resolves to `{ kind: 'token', token }` when signed in
 * straight away (plain members), or `{ kind: 'code', challenge }` when a
 * code was emailed (super admins, admins, and the Follow-up unit's leaders
 * and assistant leaders).
 */
export function useSignIn() {
  return useMutation({
    mutationFn: async (credentials) => {
      const { data } = await apiRequest('signIn', { body: credentials });
      return typeof data.token === 'string' ? { kind: 'token', token: data } : { kind: 'code', challenge: data };
    },
  });
}
