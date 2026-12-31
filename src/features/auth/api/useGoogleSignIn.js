import { useMutation, useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

/** Which other ways to sign in are set up: `{ google: boolean }`. */
export const useAuthProviders = () =>
  useQuery({
    queryKey: ['auth', 'providers'],
    queryFn: ({ signal }) => apiRequest('authProviders', { signal }).then((body) => body.data),
    staleTime: 10 * 60 * 1000,
  });

/** Swaps the one-time hand-off code Google's trip left in the address for a token. */
export const useGoogleExchange = () =>
  useMutation({ mutationFn: async (code) => (await apiRequest('googleExchange', { body: { code } })).data });
