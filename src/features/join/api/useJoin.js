import { useMutation, useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

/**
 * Checks the church's join link: `{ church: { name, country_code } }`.
 * @param {string} token
 */
export const useJoinLink = (token) =>
  useQuery({
    queryKey: ['join', 'link', token],
    queryFn: ({ signal }) => apiRequest('joinLinkInfo', { params: { token }, signal }).then((body) => body.data),
    staleTime: Infinity,
  });

/**
 * Asks to join (the account waits for approval).
 * @param {string} token
 */
export const useJoin = (token) => useMutation({ mutationFn: (body) => apiRequest('join', { params: { token }, body }) });
