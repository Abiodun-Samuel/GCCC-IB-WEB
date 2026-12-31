import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';
import { fetchAllPages } from '@/lib/api/fetchAllPages';

// The church's services (phase D, phase O): admins keep them; attendance and
// visits are recorded against them.

export const SERVICES_KEY = ['services'];

/** Every service, weekly first, the archived last (OpenAPI Service[]). */
export function useServices() {
  return useQuery({
    queryKey: [...SERVICES_KEY, 'list'],
    queryFn: ({ signal }) => fetchAllPages('services', { signal }),
  });
}

/** Refreshes the services and what's built on them: attendance's choice of services, and Home's next service. */
function useServicesChanged() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: SERVICES_KEY });
    queryClient.invalidateQueries({ queryKey: ['attendance'] });
    queryClient.invalidateQueries({ queryKey: ['home'] });
  };
}

/** Adds a service (`{ body }`) or changes one (`{ id, body }`). */
export function useSaveService() {
  return useMutation({
    mutationFn: async ({ id, body }) =>
      (
        await apiRequest(id ? 'updateService' : 'createService', {
          ...(id ? { params: { service: id } } : {}),
          body,
        })
      ).data,
    onSuccess: useServicesChanged(),
  });
}

/** Deletes a service nothing was recorded for (by id). */
export function useDeleteService() {
  return useMutation({
    mutationFn: (id) => apiRequest('deleteService', { params: { service: id } }),
    onSuccess: useServicesChanged(),
  });
}
