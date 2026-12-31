import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

/** Uploads a logo file for the church. Resolves to the updated church. */
export function useUploadChurchLogo() {
  return useMutation({
    mutationFn: async (file) => {
      const form = new FormData();
      form.append('logo', file);
      return (await apiRequest('churchLogo', { body: form })).data;
    },
  });
}

/** Removes the church's logo. Resolves to the updated church. */
export function useRemoveChurchLogo() {
  return useMutation({
    mutationFn: async () => (await apiRequest('deleteChurchLogo')).data,
  });
}
