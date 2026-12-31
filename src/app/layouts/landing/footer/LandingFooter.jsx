import { PAGE_WIDTH } from '@/components/ui/PageHero/pageWidth';
import { PAGE_BG } from '@/features/homepage/components/shared/AnimatedBackground';
import { cn } from '@/lib/cn';
import { churchFacts } from '@/lib/format/churchFacts';
import { FooterLinks } from './FooterLinks';
import { FooterNewsletter } from './FooterNewsletter';
import { FooterVisit } from './FooterVisit';
import { NightSky } from './NightSky';
import { usePointerTilt } from './usePointerTilt';

/**
 * The website's footer, the very same under every page of it (owner,
 * 2026-12-30: "same footer across board"), on one night sky: where the church
 * is, with the old site's globe and the way to the contact page; the
 * newsletter; and the links. Each fact is in it once. Everything comes from the church's details. It's night in both
 * themes, so all of it wears the dark theme's colours (the `dark` class).
 * @param {{
 *   home: ReturnType<typeof import('@/features/homepage').homeChurch>,
 *   has?: { events?: boolean, gallery?: boolean },
 * }} props the church's details; whether there are featured events and gallery photos
 */
export function LandingFooter({ home, has }) {
  const facts = churchFacts(home.church);
  const { area, tilt } = usePointerTilt();

  return (
    // overflow-clip, as in the hero: the sky's glows reach past the edge, and going to a link here must not slide the rest.
    <footer {...area} className="dark relative overflow-clip" style={{ background: PAGE_BG }}>
      <NightSky />
      <div className={cn('relative', PAGE_WIDTH)}>
        <FooterVisit home={home} facts={facts} tilt={tilt} />
        <FooterNewsletter />
        <FooterLinks home={home} facts={facts} has={has} />
      </div>
    </footer>
  );
}
