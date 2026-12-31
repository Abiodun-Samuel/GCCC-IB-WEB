import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

/** GET /public/service-times: when the church meets each week, for anyone. */
export const useServiceTimes = () =>
  useQuery({
    queryKey: ['public', 'service-times'],
    queryFn: ({ signal }) => apiRequest('publicServiceTimes', { signal }).then((body) => body.data),
    staleTime: 5 * 60_000,
  });
