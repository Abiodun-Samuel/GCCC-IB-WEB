import { MessageCircle, Navigation } from 'lucide-react';
import { useId } from 'react';
import { buttonClasses } from '@/components/ui/Button/Button';
import { Link } from '@/components/ui/Link/Link';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { CONTACT_PATH } from '@/features/contact';
import Reveal from '@/features/homepage/components/shared/Reveal';
import SectionHeader from '@/features/homepage/components/shared/SectionHeader';
import { ChurchMap } from './ChurchMap';
import { ChurchGlobe } from './globe/ChurchGlobe';

const MAP = 'relative h-60 sm:h-72';

/** Where it is on the map, and what to do next: go there, or write first. Its address is in the links below, once. */
function Place({ home, facts }) {
  const onMap = home.church || home.loading;
  const contact = (
    <Link variant="button" buttonVariant={onMap ? 'feature-outline' : 'primary'} to={CONTACT_PATH} className="w-full sm:w-auto">
      <MessageCircle className="size-4" aria-hidden="true" />
      Contact us
    </Link>
  );
  if (!onMap) return contact;

  return (
    <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#06182a]">
      {home.loading ? (
        <div aria-hidden="true" data-visit-loading="" className={MAP}>
          <Skeleton className="size-full rounded-none opacity-10" />
        </div>
      ) : (
        <div className={MAP}>
          <ChurchMap name={home.name} src={facts.mapEmbedUrl} />
        </div>
      )}
      <div className="flex flex-col gap-3 p-5 sm:flex-row sm:p-6">
        {home.loading && <Skeleton data-directions-loading="" control="md" className="w-full sm:w-40" />}
        {facts.directionsUrl && (
          <a href={facts.directionsUrl} target="_blank" rel="noopener noreferrer" className={`w-full sm:w-auto ${buttonClasses('primary', 'md')}`}>
            <Navigation className="size-4" aria-hidden="true" />
            Get directions <span className="sr-only">(opens in a new tab)</span>
          </a>
        )}
        {contact}
      </div>
    </div>
  );
}

/**
 * The footer's first part: the old site's spinning globe beside where the
 * church is, and the way to the contact page. "Join Our Community" on the
 * homepage goes here.
 * @param {{
 *   home: ReturnType<typeof import('@/features/homepage').homeChurch>,
 *   facts: ReturnType<typeof import('@/lib/format/churchFacts').churchFacts>,
 *   tilt: object | null,
 * }} props `tilt`: the globe's pointer-led rotation (usePointerTilt)
 */
export function FooterVisit({ home, facts, tilt }) {
  const titleId = useId();

  return (
    <section
      id="visit"
      aria-labelledby={titleId}
      // The page pads for the fixed header (theme.css): 64px on phones, so 16px more here.
      className="grid scroll-mt-4 gap-x-14 pt-20 sm:scroll-mt-0 sm:pt-24 lg:grid-cols-2 lg:grid-rows-[1fr_auto_auto_1fr]"
    >
      <SectionHeader
        eyebrow="Visit us"
        titleId={titleId}
        titleLead="Find Your"
        titleAccent="Way Home"
        subtitle="Come and experience God’s presence with us. There is always a place for you here."
        className="mb-0 sm:mb-0 lg:col-start-2 lg:row-start-2"
      />
      {/* The sphere fills about three quarters of its box: the margins take back the empty rest. */}
      <ChurchGlobe
        home={home}
        tilt={tilt}
        className="mx-auto -mt-5 -mb-1 w-full max-w-sm sm:max-w-md lg:col-start-1 lg:row-span-4 lg:row-start-1 lg:-my-12 lg:max-w-[35rem] lg:self-center"
      />
      {/* Over the globe's box, which can reach under it, so it takes the clicks. */}
      <Reveal className="relative z-10 lg:col-start-2 lg:row-start-3 lg:mt-8">
        <Place home={home} facts={facts} />
      </Reveal>
    </section>
  );
}
