import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

/** The church's public details (round C2): one query for every page's header, footer and title. */
export const CHURCH_PROFILE_KEY = ['church', 'profile'];

/**
 * GET /church/profile: the church's name and its short form, tagline, logo,
 * address, contacts and socials.
 */
export const useChurchProfile = () =>
  useQuery({
    queryKey: CHURCH_PROFILE_KEY,
    queryFn: ({ signal }) => apiRequest('churchProfile', { signal }).then((body) => body.data),
    // A save in settings refreshes it at once; the API revalidates its copy by ETag, so the refetch is fresh.
    staleTime: 60_000,
  });

