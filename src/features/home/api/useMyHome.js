import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

// What a person's own Home shows them (phase F, spec 12). Each is fetched
// afresh when Home opens, like the counts: the day moves on.

const HOME_KEY = ['home'];

/** A first timer's own journey and who follows them up (OpenAPI GET /me/journey). */
export function useMyJourney() {
  return useQuery({
    queryKey: [...HOME_KEY, 'journey'],
    queryFn: ({ signal }) => apiRequest('myJourney', { signal }).then((body) => body.data),
    staleTime: 0,
  });
}

/** The next service still to come, or null (OpenAPI GET /me/next-service). */
export function useNextService() {
  return useQuery({
    queryKey: [...HOME_KEY, 'next-service'],
    queryFn: ({ signal }) => apiRequest('nextService', { signal }).then((body) => body.data),
    staleTime: 0,
  });
}

/** The Glory Team's birthdays this month (OpenAPI GET /glory-team/birthdays). */
export function useTeamBirthdays() {
  return useQuery({
    queryKey: [...HOME_KEY, 'birthdays'],
    queryFn: ({ signal }) => apiRequest('teamBirthdays', { signal }).then((body) => body.data),
    staleTime: 0,
  });
}
