import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

/** Cache key part for the website's forms. */
export const FORMS_KEY = ['form-responses'];

/**
 * One page of the website's forms (`{ data, meta }`, `meta.open` counting
 * each kind's open ones). Always a POST to form-responses/search, so a
 * searched name or phone never goes in a URL.
 * @param {{ kind?: string, status?: 'open' | 'done' | 'all', share?: 'yes' | 'no', from?: string, to?: string, search?: string, page?: number }} params
 */
export function useFormResponses({ kind, status, share, from, to, search, page } = {}) {
  const filter = { kind, status, share, from, to };
  return useQuery({
    queryKey: [...FORMS_KEY, 'list', { filter, search, page }],
    queryFn: ({ signal }) => apiRequest('searchFormResponses', { body: { filter, search, page }, signal }),
    placeholderData: keepPreviousData,
  });
}

/** One of the website's forms in full. */
export function useFormResponse(id) {
  return useQuery({
    queryKey: [...FORMS_KEY, 'detail', id],
    queryFn: ({ signal }) => apiRequest('formResponse', { params: { formResponse: id }, signal }).then((body) => body.data),
  });
}

/** Marks forms done or open again: `{ ids, status }`. The lists and those forms refresh. */
export function useSetFormStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body) => (await apiRequest('setFormResponsesStatus', { body })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: FORMS_KEY }),
  });
}

/** Deletes forms for good: `{ ids }`. The lists refresh. */
export function useDeleteForms() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body) => (await apiRequest('deleteFormResponses', { body })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...FORMS_KEY, 'list'] }),
  });
}
