import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';
import { UNITS_KEY } from './useUnits';

/** One unit, with its leaders, member count, the viewer's place and what they may do (OpenAPI Unit). */
export function useUnit(id) {
  return useQuery({
    queryKey: [...UNITS_KEY, id],
    queryFn: async ({ signal }) =>
      (await apiRequest('unit', { params: { unit: id }, signal })).data,
  });
}
