import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

/**
 * Sign-in step 2: the emailed code. Resolves to the token data
 * (`{ token, expires_at, account }`).
 */
export function useVerifyCode() {
  return useMutation({
    mutationFn: async ({ challengeId, code }) => {
      const { data } = await apiRequest('verifySignIn', { body: { challenge_id: challengeId, code } });
      return data;
    },
  });
}
