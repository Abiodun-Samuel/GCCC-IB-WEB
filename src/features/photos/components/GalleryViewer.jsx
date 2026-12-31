import { useCallback, useEffect, useEffectEvent, useMemo, useState } from 'react';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { isApiError } from '@/lib/api/errors';
import { useGallery, useGalleryPhoto } from '../api/usePhotos';
import { PhotoLightbox } from './PhotoLightbox';

const NONE = Object.freeze([]);

const whyNot = (error) => (isApiError(error) && error.status === 404 ? 'That photo isn’t in the gallery any more.' : errorMessage(error));

/**
 * The viewer over the gallery, or one album of it. It opens at once on the
 * photos the page already has, and loads the rest as it nears them. A shared
 * link's photo that isn't among them yet is fetched by itself and shown
 * first; one that's gone closes the viewer and says so.
 * @param {{
 *   viewer: ReturnType<typeof import('../hooks/useOpenPhoto').useOpenPhoto>,
 *   photos?: object[],
 *   total?: number,
 *   album?: string | null,
 * }} props `photos` and `total`: what the page has already, for the homepage's wall
 */
export function GalleryViewer({ viewer, photos = NONE, total = photos.length, album = null }) {
  const toast = useToast();
  const { openId, show, close } = viewer;
  const isOpen = openId !== null;
  const gallery = useGallery({ album, enabled: isOpen });
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = gallery;
  const loaded = gallery.data?.photos ?? photos;

  // The photo a shared link opened at, kept first until the viewer closes, so the others don't shift under it.
  const [first, setFirst] = useState(null);
  const listed = first?.id === openId || loaded.some((photo) => photo.id === openId);
  const shared = useGalleryPhoto(openId, { enabled: isOpen && !listed && !gallery.isPending });
  if (shared.data && !listed && isOpen) setFirst(shared.data);
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (isOpen) setFirst(null);
  }

  const all = useMemo(() => (first ? [first, ...loaded.filter((photo) => photo.id !== first.id)] : loaded), [first, loaded]);

  const error = isOpen && !listed ? shared.error : null;
  const giveUp = useEffectEvent(() => {
    toast.error(whyNot(error));
    close();
  });
  useEffect(() => {
    if (error) giveUp();
  }, [error]);

  const loadMore = useCallback(() => {
    if (!isFetchingNextPage) fetchNextPage();
  }, [isFetchingNextPage, fetchNextPage]);

  return (
    <PhotoLightbox
      photos={all}
      total={Math.max(gallery.data?.total ?? total, all.length)}
      openId={openId}
      onShow={show}
      onClose={close}
      onNearlyOut={hasNextPage ? loadMore : undefined}
    />
  );
}
