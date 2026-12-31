import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

// Pictures for emails (phase B, spec 17.4).

const IMAGES_KEY = ['email-images'];

/** One page of the library (30 a page, newest first), each picture with where it's used. */
export function useEmailImages(page = 1) {
  return useQuery({
    queryKey: [...IMAGES_KEY, { page }],
    queryFn: ({ signal }) => apiRequest('emailImages', { query: { page }, signal }),
    placeholderData: keepPreviousData,
  });
}

/** Uploads a picture to the library. Resolves to the stored picture. */
export function useUploadEmailImage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (file) => {
      const form = new FormData();
      form.append('image', file);
      return (await apiRequest('uploadEmailImage', { body: form })).data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: IMAGES_KEY }),
  });
}

/** Deletes a picture; a 409 `image_in_use` says where it's still used (`error.details.uses`). */
export function useDeleteEmailImage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => apiRequest('deleteEmailImage', { params: { image: id } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: IMAGES_KEY }),
  });
}
