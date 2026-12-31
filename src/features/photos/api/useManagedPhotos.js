import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';
import { couldNotLoad } from '@/lib/api/queries';
import { PHOTOS_KEY } from './usePhotos';

// Managing the website's photos (ADR 0063): admins and super admins. Every
// change refreshes the public ones too, as "Visit the website" is a click away.

const MANAGED_KEY = [...PHOTOS_KEY, 'managed'];
const ALBUMS_KEY = [...PHOTOS_KEY, 'managed-albums'];
const ORDER_KEY = [...PHOTOS_KEY, 'order'];

const sectionKey = (section) => [...MANAGED_KEY, section];

/** Refreshes everything about the website's photos. */
export function useRefreshPhotos() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: PHOTOS_KEY });
}

/**
 * A section's photos, all of them and in order, with how many every section
 * has. Moving to another section keeps the counts while its photos load.
 * @param {'gallery' | 'about' | 'hero'} section
 * @returns {{ photos: object[] | null, counts: Record<string, number> | undefined, limit: number | null, error: unknown, reload: () => void }}
 *   `photos`: null while they load
 */
export function useManagedPhotos(section) {
  const query = useQuery({
    queryKey: sectionKey(section),
    queryFn: ({ signal }) => apiRequest('managedPhotos', { query: { section }, signal }),
    placeholderData: (previous) => previous && { ...previous, data: null },
  });
  const photos = query.data?.data ?? null;
  return {
    photos,
    counts: query.data?.meta.counts,
    limit: photos && query.data.meta.limit,
    error: couldNotLoad(query) ? query.error : null,
    reload: query.refetch,
  };
}

/**
 * Adds a photo to a section: `{ section, file, description, albumId }`. It
 * shows at the end of its section at once; refresh once the last one is up.
 */
export function useUploadPhoto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ section, file, description, albumId }) => {
      const form = new FormData();
      form.append('section', section);
      form.append('description', description);
      if (albumId) form.append('album_id', albumId);
      form.append('image', file);
      return (await apiRequest('uploadPhoto', { body: form })).data;
    },
    onSuccess: (photo) => {
      const counted = ({ meta, data }) => ({
        data,
        meta: { ...meta, counts: { ...meta.counts, [photo.section]: meta.counts[photo.section] + 1 } },
      });
      queryClient.setQueriesData({ queryKey: MANAGED_KEY }, (old) => old && counted(old));
      queryClient.setQueryData(sectionKey(photo.section), (old) => old && { ...old, data: [...old.data, photo] });
    },
  });
}

/** Changes one photo: `{ id, changes: { description?, focus?, album_id?, hidden? } }`. */
export function useUpdatePhoto() {
  const refresh = useRefreshPhotos();
  return useMutation({
    mutationFn: async ({ id, changes }) => (await apiRequest('updatePhoto', { params: { photo: id }, body: changes })).data,
    onSuccess: refresh,
  });
}

/** Hides, shows or moves several to an album: `{ ids, changes: { hidden?, album_id? } }`. Resolves to how many. */
export function useUpdatePhotos() {
  const refresh = useRefreshPhotos();
  return useMutation({
    mutationFn: async ({ ids, changes }) => (await apiRequest('updatePhotos', { body: { ids, ...changes } })).data.updated,
    onSuccess: refresh,
  });
}

/** Deletes photos for good, by their ids. */
export function useDeletePhotos() {
  const refresh = useRefreshPhotos();
  return useMutation({
    mutationFn: (ids) => apiRequest('deletePhotos', { body: { ids } }),
    onSuccess: refresh,
  });
}

/**
 * Puts a section's photos in order: every id, first to last. They move at
 * once, and go back if it can't be saved. Several quick moves are saved in
 * turn, and only the last refreshes, so none jumps back meanwhile.
 * @param {'gallery' | 'about' | 'hero'} section
 */
export function useOrderPhotos(section) {
  const queryClient = useQueryClient();
  const refresh = useRefreshPhotos();
  return useMutation({
    mutationKey: ORDER_KEY,
    scope: { id: ORDER_KEY.join('-') },
    mutationFn: (ids) => apiRequest('orderPhotos', { body: { section, ids } }),
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey: sectionKey(section) });
      queryClient.setQueryData(sectionKey(section), (old) => {
        if (!old) return old;
        const byId = new Map(old.data.map((photo) => [photo.id, photo]));
        return { ...old, data: ids.map((id) => byId.get(id)).filter(Boolean) };
      });
    },
    // After a failure too: the server's own order comes back.
    onSettled: () => (queryClient.isMutating({ mutationKey: ORDER_KEY }) === 1 ? refresh() : undefined),
  });
}

/**
 * The gallery's albums in order, each with how many photos it has, hidden ones too.
 * @param {{ enabled?: boolean }} [options]
 */
export const usePhotoAlbums = ({ enabled = true } = {}) =>
  useQuery({
    queryKey: ALBUMS_KEY,
    queryFn: ({ signal }) => apiRequest('photoAlbums', { signal }).then((body) => body.data),
    enabled,
  });

/** Adds an album, or renames one: `{ id?, name }`. Resolves to it. */
export function useSaveAlbum() {
  const refresh = useRefreshPhotos();
  return useMutation({
    mutationFn: async ({ id, name }) =>
      (await (id ? apiRequest('renamePhotoAlbum', { params: { album: id }, body: { name } }) : apiRequest('createPhotoAlbum', { body: { name } }))).data,
    onSuccess: refresh,
  });
}

/** Deletes an album, by its id; its photos stay in the gallery. */
export function useDeleteAlbum() {
  const refresh = useRefreshPhotos();
  return useMutation({
    mutationFn: (id) => apiRequest('deletePhotoAlbum', { params: { album: id } }),
    onSuccess: refresh,
  });
}

/** Puts the albums in order: every id, first to last. */
export function useOrderAlbums() {
  const refresh = useRefreshPhotos();
  return useMutation({
    mutationFn: (ids) => apiRequest('orderPhotoAlbums', { body: { ids } }),
    onSuccess: refresh,
  });
}
