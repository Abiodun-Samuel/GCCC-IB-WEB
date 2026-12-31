import { memo } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { buttonClasses } from '@/components/ui/Button/Button';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import Reveal from '@/features/homepage/components/shared/Reveal';
import SectionHeader from '@/features/homepage/components/shared/SectionHeader';
import { SECTION_SPACING } from '@/features/homepage/utils/constants';
import { GalleryViewer, PhotoWall, PhotoWallSkeleton, useOpenPhoto } from '@/features/photos';
import { cn } from '@/lib/cn';
import { plural } from '@/lib/format/format';

/** The way to every photo: beside the heading, and on a phone under the wall. */
const SeeAll = ({ total, className }) => (
  <Link to="/gallery" className={cn(buttonClasses('secondary', 'lg'), className)}>
    See all {plural(total, 'photo', 'photos')}
    <ArrowRight className="size-4" aria-hidden="true" />
  </Link>
);

/**
 * The homepage's one gallery (owner, 2026-12-28: "unify them to just 1 section"):
 * a wall of its first photos, edge to edge (ADR 0063), each opening large, and
 * the way to them all. The page draws it only while there are photos, or while
 * they load: then the wall's placeholder keeps the very same room.
 * @param {{ photos: object[], total: number, loading: boolean }} props `total`: how many the whole gallery has
 */
const GallerySection = ({ photos, total, loading }) => {
  const viewer = useOpenPhoto();
  const place = { side: 'hidden sm:inline-flex', under: 'flex w-full sm:hidden' };

  return (
    <section aria-labelledby="gallery-title" className={`relative w-full bg-white ${SECTION_SPACING} dark:bg-gray-950`}>
      <div className="container mx-auto px-2">
        <SectionHeader
          tone="light"
          eyebrow="In Pictures"
          titleId="gallery-title"
          titleLead="Every Face,"
          titleAccent="Every Story"
          className="mb-8 sm:mb-11"
          action={loading ? <Skeleton className={cn('h-11 w-48', place.side)} /> : <SeeAll total={total} className={place.side} />}
        />
      </div>
      <Reveal className="px-1.5 sm:px-2">
        {loading ? <PhotoWallSkeleton /> : <PhotoWall photos={photos} label="Photos from the gallery" onOpen={viewer.open} />}
      </Reveal>
      <div className="container mx-auto mt-5 px-2 sm:hidden">
        {loading ? <Skeleton className={cn('h-11', place.under)} /> : <SeeAll total={total} className={place.under} />}
      </div>
      {!loading && <GalleryViewer viewer={viewer} photos={photos} total={total} />}
    </section>
  );
};

export default memo(GallerySection);
