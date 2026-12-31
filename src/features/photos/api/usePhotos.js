import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';
import { nextPage } from '@/lib/api/queries';

// The website's photos (ADR 0063), as visitors get them: only the shown ones.

/** Every photo query starts with this key; a change in the dashboard refreshes them all. */
export const PHOTOS_KEY = ['photos'];

const NONE = Object.freeze([]);

/**
 * The homepage's photos: the hero's, About's and the gallery's first 12, each
 * in the dashboard's order. While they load, or if they can't, there are none:
 * the hero and About keep their room and there's no gallery.
 * @returns {{ hero: object[], about: object[], gallery: object[], galleryTotal: number, loading: boolean }}
 */
export function useWebsitePhotos() {
  const photos = useQuery({
    queryKey: [...PHOTOS_KEY, 'website'],
    queryFn: ({ signal }) => apiRequest('websitePhotos', { signal }).then((body) => body.data),
    staleTime: 60_000,
  });
  return {
    hero: photos.data?.hero ?? NONE,
    about: photos.data?.about ?? NONE,
    gallery: photos.data?.gallery ?? NONE,
    galleryTotal: photos.data?.gallery_total ?? 0,
    loading: photos.isPending,
  };
}

/** Each photo once, though one added meanwhile pushes another onto the next page too. */
const photosOf = (pages) => [...new Map(pages.flatMap((page) => page.data).map((photo) => [photo.id, photo])).values()];

const galleryPages = (data) => ({ photos: photosOf(data.pages), total: data.pages[0].meta.total });

/**
 * The gallery, or one album of it, 24 photos at a time; `fetchNextPage()` loads more.
 * @param {{ album?: string | null, enabled?: boolean }} [options]
 */
export const useGallery = ({ album = null, enabled = true } = {}) =>
  useInfiniteQuery({
    queryKey: [...PHOTOS_KEY, 'gallery', { album }],
    queryFn: ({ pageParam, signal }) => apiRequest('gallery', { query: { album, page: pageParam }, signal }),
    initialPageParam: 1,
    getNextPageParam: nextPage,
    select: galleryPages,
    staleTime: 60_000,
    enabled,
  });

/** The albums with photos to show, each with how many. */
export const useGalleryAlbums = () =>
  useQuery({
    queryKey: [...PHOTOS_KEY, 'albums'],
    queryFn: ({ signal }) => apiRequest('galleryAlbums', { signal }).then((body) => body.data),
    staleTime: 60_000,
  });

/** One gallery photo by its id, for a shared link: a 404 once it's hidden or deleted. */
export const useGalleryPhoto = (id, { enabled }) =>
  useQuery({
    queryKey: [...PHOTOS_KEY, 'photo', id],
    queryFn: ({ signal }) => apiRequest('galleryPhoto', { params: { photo: id }, signal }).then((body) => body.data),
    staleTime: 60_000,
    enabled,
  });
