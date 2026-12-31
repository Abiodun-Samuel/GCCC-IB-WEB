import { useMutation, useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

// The newsletter on the website (ADR 0067): signing up, and its emails' links. No sign-in.

/** Signs `{ first_name, email, website }` up. Resolves to `{ status: 'check_email' | 'subscribed' }`. */
export const useSignUpForNewsletter = () =>
  useMutation({ mutationFn: async (body) => (await apiRequest('signUpForNewsletter', { body })).data });

/** Confirms a sign-up by its link's token. Resolves to `{ church_name, status }`. */
export const useConfirmNewsletter = () =>
  useMutation({ mutationFn: async (token) => (await apiRequest('confirmNewsletter', { body: { token } })).data });

/** What an "Unsubscribe" link is about: `{ church_name, status }`. */
export const useNewsletterLink = (token) =>
  useQuery({
    queryKey: ['newsletter-link', token],
    queryFn: ({ signal }) => apiRequest('newsletterLink', { query: { token }, signal }).then((body) => body.data),
    enabled: Boolean(token),
    retry: false,
  });

/** Unsubscribes the link's person from the newsletter only. Resolves to `{ church_name, status }`. */
export const useUnsubscribe = () =>
  useMutation({ mutationFn: async (token) => (await apiRequest('unsubscribeFromNewsletter', { query: { token } })).data });
