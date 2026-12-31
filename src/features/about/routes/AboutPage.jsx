import { useOutletContext } from 'react-router';
import { PageHero } from '@/components/ui/PageHero/PageHero';
import { TextSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { usePageTitle } from '@/hooks/usePageTitle';
import { WELCOME } from '@/features/homepage';
import { JoinUs } from '../components/JoinUs';
import { LifeTogether } from '../components/LifeTogether';
import { OurStory } from '../components/OurStory';
import { OurValues } from '../components/OurValues';

/** How many photos the row takes, after the story's own. */
const ROW = 3;

/** The tagline's two lines while the church's details load. */
const TAGLINE_LOADING = <TextSkeleton data-tagline-skeleton="" widths={['w-full', 'w-2/5']} bar="h-5 bg-on-feature/10" />;

/**
 * Who the church is (owner, 2026-12-30, ADR 0068), in the website's frame:
 * its story, what it lives by, its life together in pictures once About has
 * enough of them, then where it's going, when it meets and how to come. Every
 * word is the church's own: from Church details, Services, or the old site.
 */
export function AboutPage() {
  usePageTitle('About us');
  const { home, photos } = useOutletContext();
  const [first, ...others] = photos.about;

  return (
    <main id="main">
      <PageHero title="About us" intro={home.loading ? TAGLINE_LOADING : (home.tagline ?? WELCOME)} />
      <OurStory home={home} photo={first} photosLoading={photos.loading} />
      <OurValues />
      {others.length >= ROW && <LifeTogether photos={others.slice(0, ROW)} galleryLink={photos.galleryTotal > 0} />}
      <JoinUs />
    </main>
  );
}
