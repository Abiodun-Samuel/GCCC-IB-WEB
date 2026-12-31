import { MotionConfig } from 'framer-motion';
import { Outlet } from 'react-router';
import { SkipLink } from '@/components/ui/SkipLink/SkipLink';
// The hooks alone, not the features' indexes, which also carry their pages' parts.
import { useChurchProfile } from '@/features/church/api/useChurchProfile';
import { useFeaturedEvents } from '@/features/events/api/useEvents';
import { useWebsitePhotos } from '@/features/photos/api/usePhotos';
import { useSermonHighlights } from '@/features/sermons/api/useSermons';
import { homeChurch } from '@/features/homepage';
import BackToTop from './BackToTop';
import HomeHeader from './HomeHeader';
import { LandingFooter } from './footer/LandingFooter';

const NONE = Object.freeze([]);

/**
 * The website's frame: the homepage, about, sermons, gallery, events, contact, forms and privacy (phase
 * H, the old homepage's, restored at the owner's word): its fixed header, the
 * page, and its footer, the same under each (where the church is, with the
 * globe and the map; the newsletter; the links). It reads the church's
 * details, the featured events, the latest sermons and the website's photos
 * once, for all three: the header's and footer's Events link shows only with
 * some events (phase J) and Gallery only with photos in it (ADR 0063);
 * Sermons is always there (phase O).
 * Under reduced motion (the system's setting), nothing slides,
 * scales or tilts; fades stay.
 */
export function LandingLayout() {
  const home = homeChurch(useChurchProfile());
  const featured = useFeaturedEvents();
  const highlights = useSermonHighlights();
  const photos = useWebsitePhotos();
  // Nothing to show while they load or if they can't: the page simply has no events or sermons section.
  const events = featured.data ?? NONE;
  const sermons = highlights.data ?? NONE;
  // The gallery's links hold their place while it loads, as its section does, so nothing beside them moves.
  const has = { events: events.length > 0, gallery: photos.loading || photos.galleryTotal > 0 };

  return (
    <MotionConfig reducedMotion="user">
      <SkipLink />
      <HomeHeader home={home} has={has} />
      {/* Clips (not a scroll box), so a page's sticky parts, like the forms page's panel, still stick. */}
      <div className="relative mx-auto min-h-screen w-full overflow-clip bg-white dark:bg-gray-950">
        <Outlet context={{ home, events, sermons, photos }} />
      </div>
      <LandingFooter home={home} has={has} />
      <BackToTop />
    </MotionConfig>
  );
}
