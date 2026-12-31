import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiDownload, apiRequest } from '@/lib/api/client';
import { saveFile } from '@/lib/files/saveFile';
import { PEOPLE_KEY } from './usePeople';

/** Downloads the upload template; `mutate('xlsx' | 'csv')` saves the file. */
export const useDownloadTemplate = () =>
  useMutation({
    mutationFn: async (format) =>
      saveFile(
        await apiDownload('uploadTemplate', { query: { format } }),
        `people-upload-template.${format}`,
      ),
  });

/**
 * Uploads a file with the consent tick (`mutate({ file, membership? })`).
 * `membership` goes only when an admin chose who's in the file (phase B).
 * Resolves to the preview.
 */
export const useCreateUpload = () =>
  useMutation({
    mutationFn: async ({ file, membership }) => {
      const body = new FormData();
      body.append('file', file);
      if (membership) body.append('membership', membership);
      body.append('consent', '1');
      return (await apiRequest('createUpload', { body })).data;
    },
  });

/** An upload's preview (only its uploader's, for 24 hours). Not retried: a 404 means it's gone. */
export function useUpload(id) {
  return useQuery({
    queryKey: [...PEOPLE_KEY, 'upload', id],
    queryFn: ({ signal }) =>
      apiRequest('upload', { params: { upload: id }, signal }).then((body) => body.data),
    enabled: Boolean(id),
    retry: false,
  });
}

/**
 * Adds an upload's ready rows (`{ source, assign, user_id? }`). Resolves to `{ added, skipped }`.
 * Refreshes the people lists only: the API has deleted the upload, so
 * reloading its preview would replace the page before it can move on.
 */
export function useConfirmUpload(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body) => (await apiRequest('confirmUpload', { params: { upload: id }, body })).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...PEOPLE_KEY, 'list'] });
    },
  });
}

/** Discards an upload. */
export const useDiscardUpload = (id) =>
  useMutation({ mutationFn: () => apiRequest('discardUpload', { params: { upload: id } }) });
