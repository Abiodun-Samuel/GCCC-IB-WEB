import { MapPin, Send, ShieldCheck } from 'lucide-react';
import { useId } from 'react';
import { Link } from 'react-router';
import { BrandMark } from '@/components/ui/BrandMark/BrandMark';
import { buttonClasses } from '@/components/ui/Button/Button';
import { Skeleton, TextSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { SocialIcon } from '@/components/ui/SocialIcon/SocialIcon';
import { CONTROL_SQUARE, TOUCH_HEIGHT } from '@/components/ui/controlSize';
import { introductionOf, paragraphsOf } from '@/features/homepage';
import { PRIVACY_PATH } from '@/features/privacy';
import { cn } from '@/lib/cn';
import { useSectionLink } from '../useSectionLink';
import { pagesToShow } from '../websitePages';

/** The header leaves it out: it's looked for down here. */
const PRIVACY = { label: 'Privacy', icon: ShieldCheck, href: PRIVACY_PATH };

const HEADING = 'text-base font-semibold text-white';
const LINK = cn(
  'group inline-flex max-w-full items-start gap-3 py-1.5 text-sm leading-6 text-white/70 underline-offset-4 transition-colors hover:text-white pointer-coarse:items-start',
  TOUCH_HEIGHT,
);

/** A link's icon, then its words, which alone are underlined. */
function LinkWords({ icon: Icon, children }) {
  return (
    <>
      <Icon className="mt-1 size-4 shrink-0 text-[#38b6f0] pointer-coarse:mt-0" aria-hidden="true" />
      <span className="min-w-0 -mt-1 wrap-anywhere group-hover:underline">{children}</span>
    </>
  );
}

/** A page's link, or a section's of the homepage. */
function PageLink({ page: { label, icon, href, section } }) {
  const toSection = useSectionLink();
  const words = <LinkWords icon={icon}>{label}</LinkWords>;
  if (!section) {
    return (
      <Link to={href} className={LINK}>
        {words}
      </Link>
    );
  }
  return (
    <a
      href={href}
      onClick={(event) => {
        event.preventDefault();
        toSection(section);
      }}
      className={LINK}
    >
      {words}
    </a>
  );
}

/** The church's address, which opens its map, then its phone and email, those it has. */
function WaysToReach({ facts, name, labelledBy }) {
  return (
    <ul aria-labelledby={labelledBy} className="mt-4">
      <li>
        <a href={facts.mapUrl} target="_blank" rel="noopener noreferrer" className={LINK}>
          <LinkWords icon={MapPin}>
            {facts.street || name} <span className="sr-only">(opens the map in a new tab)</span>
          </LinkWords>
        </a>
      </li>
      {facts.contacts.map(({ link, icon, value }) => (
        <li key={link}>
          <a href={link} className={LINK}>
            <LinkWords icon={icon}>{value}</LinkWords>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** The same rows while the church's details load: the address's three lines, the phone and the email. */
const WAYS = [['w-60', 'w-56', 'w-24'], ['w-32'], ['w-44']];

function WaysLoading() {
  return (
    <div aria-hidden="true" data-reach-loading="" className="mt-4 flex flex-col">
      {WAYS.map((lines, index) => (
        <div key={index} className={cn('flex items-start gap-3 py-1.5 pointer-coarse:items-center', TOUCH_HEIGHT)}>
          <Skeleton className="mt-1 size-4 shrink-0 pointer-coarse:mt-0" />
          <TextSkeleton widths={lines} className="min-w-0 flex-1 text-sm leading-6" />
        </div>
      ))}
    </div>
  );
}

/** The church's social pages, those it has. */
function SocialLinks({ socials }) {
  return (
    <ul aria-label="Our social pages" className="flex flex-wrap gap-2.5">
      {socials.map(({ href, label, network }) => (
        <li key={href}>
          <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`${label} (opens in a new tab)`} className={buttonClasses('feature-outline', 'icon')}>
            {network === 'telegram' ? <Send className="size-4.5" aria-hidden="true" /> : <SocialIcon network={network} className="size-4.5" />}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Their row while the church's details load. */
function SocialsLoading() {
  return (
    <div aria-hidden="true" data-socials-loading="" className="flex flex-wrap gap-2.5">
      {[0, 1, 2, 3].map((page) => (
        <Skeleton key={page} className={CONTROL_SQUARE} />
      ))}
    </div>
  );
}

/**
 * The footer's last part: the church's logo and words, every page of the
 * website, and how to reach it; then the copyright and its social pages.
 * @param {{
 *   home: ReturnType<typeof import('@/features/homepage').homeChurch>,
 *   facts: ReturnType<typeof import('@/lib/format/churchFacts').churchFacts>,
 *   has: { events?: boolean, gallery?: boolean },
 * }} props `has`: whether there are featured events and gallery photos (Events and Gallery show only then)
 */
export function FooterLinks({ home, facts, has }) {
  const pagesId = useId();
  const reachId = useId();
  // The church's own words under its logo: the first paragraph of its "about", or its tagline.
  const blurb =
    (home.about && paragraphsOf(home.about)[0]) ||
    home.tagline ||
    introductionOf(home.name);

  return (
    <>
      <div className="grid gap-x-12 gap-y-10 py-14 sm:grid-cols-2 sm:py-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_minmax(0,4fr)] lg:gap-x-16">
        <div className="flex flex-col items-start gap-5 sm:col-span-2 lg:col-span-1">
          <Link to="/" className="inline-block" aria-label={`${home.name} homepage`}>
            <BrandMark name={home.name} logoUrl={home.logoUrl} loading={home.loading} size="md" />
          </Link>
          {home.loading ? (
            <TextSkeleton data-blurb-loading="" widths={['w-full', 'w-11/12', 'w-2/5']} className="w-full max-w-md text-sm leading-relaxed" />
          ) : (
            <p className="max-w-md text-sm leading-relaxed text-white/70">{blurb}</p>
          )}
        </div>

        <div>
          <h2 id={pagesId} className={HEADING}>
            Pages
          </h2>
          {/* Two columns, read down, as even as the number of pages allows. */}
          <ul aria-labelledby={pagesId} className="mt-4 columns-2 gap-x-6">
            {[...pagesToShow(has), PRIVACY].map((page) => (
              <li key={page.label} className="break-inside-avoid">
                <PageLink page={page} />
              </li>
            ))}
          </ul>
        </div>

        {(home.church || home.loading) && (
          <div className="min-w-0">
            <h2 id={reachId} className={HEADING}>
              Reach us
            </h2>
            {home.church ? <WaysToReach facts={facts} name={home.name} labelledBy={reachId} /> : <WaysLoading />}
          </div>
        )}
      </div>

      <div className="flex flex-col-reverse items-start gap-5 border-t border-white/10 py-6 text-sm text-white/60 sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {new Date().getFullYear()} {home.name}. All rights reserved.
        </p>
        {home.loading && <SocialsLoading />}
        {facts.socials.length > 0 && <SocialLinks socials={facts.socials} />}
      </div>
    </>
  );
}
