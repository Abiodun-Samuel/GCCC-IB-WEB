import { Images } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { Button } from '@/components/ui/Button/Button';
import { CONTROL_ROW, FOCUS_OUTLINE } from '@/components/ui/controlSize';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { PageBody, PageHero } from '@/components/ui/PageHero/PageHero';
import { usePageTitle } from '@/hooks/usePageTitle';
import { couldNotLoad } from '@/lib/api/queries';
import { cn } from '@/lib/cn';
import { plural } from '@/lib/format/format';
import { useGallery, useGalleryAlbums } from '../api/usePhotos';
import { GalleryViewer } from '../components/GalleryViewer';
import { PhotoWall, PhotoWallSkeleton } from '../components/PhotoWall';
import { useOpenPhoto } from '../hooks/useOpenPhoto';

/** One of the albums' links; the chosen one is filled. */
function AlbumLink({ to, chosen, name, count }) {
  return (
    <Link
      to={to}
      aria-current={chosen ? 'true' : undefined}
      preventScrollReset
      className={cn(
        'inline-flex items-center rounded-full border px-4 text-ui whitespace-nowrap no-underline',
        CONTROL_ROW,
        FOCUS_OUTLINE,
        chosen ? 'border-action bg-action text-on-action hover:text-on-action' : 'border-line-strong text-ink-muted hover:bg-surface-muted hover:text-ink',
      )}
    >
      {/* One inline span, so the link's flex layout doesn't split its name when it's read out. */}
      <span>
        {name}
        {count !== undefined && (
          <>
            <span className="sr-only">{`, ${plural(count, 'photo', 'photos')}`}</span>
            <span aria-hidden="true" className={cn('ml-2 tabular-nums', !chosen && 'text-ink-subtle')}>
              {count}
            </span>
          </>
        )}
      </span>
    </Link>
  );
}

/** The albums to choose from, when there are any. */
function Albums({ chosen }) {
  const albums = useGalleryAlbums();
  if (!albums.data?.length) return null;
  return (
    <nav aria-label="Albums" className="mb-8 flex flex-wrap gap-2">
      <AlbumLink to="/gallery" name="All photos" chosen={!chosen} />
      {albums.data.map((album) => (
        <AlbumLink key={album.id} to={`/gallery?album=${encodeURIComponent(album.id)}`} name={album.name} count={album.count} chosen={album.id === chosen} />
      ))}
    </nav>
  );
}

/** The wall runs almost to the screen's edges, past the page's own width: it's the photos that matter here. */
const WALL = 'px-1.5 sm:px-2';

/** The photos of the gallery or of one album, in rows, more of them as asked. */
function Photos({ album, onOpen }) {
  const gallery = useGallery({ album });

  if (gallery.isPending) {
    return (
      <div className={WALL}>
        <PhotoWallSkeleton />
      </div>
    );
  }
  if (couldNotLoad(gallery)) {
    return (
      <PageBody className="pt-0 pb-0 lg:pt-0">
        <ErrorState error={gallery.error} onRetry={() => gallery.refetch()} />
      </PageBody>
    );
  }
  if (gallery.data.total === 0) {
    return (
      <PageBody className="pt-0 pb-0 lg:pt-0">
        {album ? (
          <EmptyState
            icon={Images}
            title="No photos here"
            description="This album has no photos to show now."
            action={
              <Link variant="button" buttonVariant="secondary" to="/gallery">
                See all photos
              </Link>
            }
          />
        ) : (
          <EmptyState icon={Images} title="No photos yet" description="Photos from the church’s life together will show here." />
        )}
      </PageBody>
    );
  }
  return (
    <div className={WALL}>
      <PhotoWall flowing photos={gallery.data.photos} more={gallery.hasNextPage} label="Photos" onOpen={onOpen} />
      {gallery.hasNextPage && (
        <div className="mt-10 flex justify-center px-4">
          <Button variant="secondary" size="lg" loading={gallery.isFetchingNextPage} onClick={() => gallery.fetchNextPage()}>
            Show more photos
          </Button>
        </div>
      )}
    </div>
  );
}

/**
 * The church's gallery for everyone (ADR 0063), in the homepage's frame:
 * every photo shown, 24 at a time, or one album's, each opening large. The
 * album and the open photo are in the address, so both can be shared.
 */
export function GalleryPage() {
  usePageTitle('Gallery');
  const [params] = useSearchParams();
  const album = params.get('album');
  const viewer = useOpenPhoto();

  return (
    <main id="main">
      <PageHero title="Gallery" intro="Our life together, in pictures. Choose a photo to see it large." />
      <PageBody className="pb-0">
        <Albums chosen={album} />
      </PageBody>
      <div className="pb-20">
        <Photos album={album} onOpen={viewer.open} />
      </div>
      <GalleryViewer viewer={viewer} album={album} />
    </main>
  );
}
