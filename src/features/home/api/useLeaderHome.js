import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

// What the Homes of those who run follow-up and the church show (phase F,
// spec 12), fetched afresh when Home opens.

/** The follow-up picture: statuses, what needs attention, who follows up how many, today's services (OpenAPI GET /follow-up/overview). */
export function useFollowUpOverview() {
  return useQuery({
    queryKey: ['home', 'follow-up'],
    queryFn: ({ signal }) => apiRequest('followUpOverview', { signal }).then((body) => body.data),
    staleTime: 0,
  });
}

/** The last 7 days of email, for the super admin (OpenAPI GET /email-health). */
export function useEmailHealth() {
  return useQuery({
    queryKey: ['home', 'email-health'],
    queryFn: ({ signal }) => apiRequest('emailHealth', { signal }).then((body) => body.data),
    staleTime: 0,
  });
}
