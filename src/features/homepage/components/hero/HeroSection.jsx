import { memo, useState } from 'react';
import { motion as Motion } from 'framer-motion';
import { ArrowRight, Compass, HeartHandshake, MapPin, Phone } from 'lucide-react';
import { EASE_OUT } from '@/features/homepage/components/shared/motion';
import { addressLines } from '@/lib/format/address';
import { formatPhone } from '@/lib/format/phone';
import { buttonClasses } from '@/components/ui/Button/Button';
import { WELCOME } from '@/features/homepage/utils/churchWords';
import { toSection } from '@/features/homepage/utils/goToSection';
import { CONTAINER, DISPLAY, HERO_THEME } from './heroTheme';
import HeroPhotos from './HeroPhotos';

// The GCCC Hangout 2026 page's hero (owner, 2026-12-11: "use the hero page
// design of the hangout page in the homepage hero section"), carrying the old
// homepage's words and the church's facts, beside a living collage (HeroPhotos).

// The page's one orchestrated moment (owner, 2026-12-11: "add animations and live"): the
// name, the headline line by line, the words, the facts and the ways in rise in turn.
// Under reduced motion (MotionConfig in the frame) only the fades remain.
const INTRO = { hidden: {}, shown: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } } };
const RISE = {
  hidden: { opacity: 0, y: 24 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE_OUT } },
};

/**
 * The two facts side by side from 640px: the phone number takes the room it needs, the
 * address what's left. Neither grows past the card, so a long street is cut short in its own column.
 */
const FACT_COLUMNS = 'sm:grid-cols-[minmax(0,1fr)_auto] sm:divide-x sm:divide-y-0';

/** A fact's row: centred on phones, as the hero's words are, its words one width there (`w-56`) so the icons line up. */
const FACT_ROW = 'flex items-center justify-center gap-3.5 px-5 py-4 sm:justify-start sm:py-5 lg:gap-3 lg:px-3 xl:gap-3.5 xl:px-5';
const FACT_WORDS = 'w-56 min-w-0 sm:w-auto sm:flex-1';

/** The main line first, its detail under it (a list item: the icon can't sit inside a dl). */
const Fact = ({ icon: Icon, label, children }) => (
  <li className={`text-left ${FACT_ROW}`}>
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-(--hg-tint) text-(--hg-brand)">
      <Icon size={20} aria-hidden="true" />
    </span>
    <div className={FACT_WORDS}>
      {/* One line, however long the street: the footer has it in full, and the hero's buttons stay on a laptop's first screen. */}
      <p className="truncate text-base font-bold leading-snug text-(--hg-ink)" title={children}>{children}</p>
      <p className="mt-0.5 text-sm text-(--hg-muted)">{label}</p>
    </div>
  </li>
);

/** Where the church meets and its phone, from Church details; nothing until they're there. */
const churchFacts = (church) => {
  if (!church) return [];
  const facts = [];
  const [street, ...rest] = addressLines(church);
  if (street) facts.push({ icon: MapPin, main: street, label: rest.join(', ') || 'Where we meet' });
  if (church.contact_phone) {
    facts.push({ icon: Phone, main: formatPhone(church.contact_phone, church.country_code), label: 'Call or message us' });
  }
  return facts;
};

/** The facts' room while the church's details load: the same two rows, so nothing jumps when they arrive. */
const FactsPlaceholder = () => (
  <ul data-hero-facts-loading="" aria-hidden="true" className={`mx-auto mt-6 grid max-w-xl grid-cols-1 divide-y divide-(--hg-surface) rounded-3xl bg-(--hg-bg) ${FACT_COLUMNS}`}>
    {[0, 1].map((row) => (
      <li key={row} className={FACT_ROW}>
        <span className="h-11 w-11 shrink-0 rounded-2xl bg-(--hg-tint)" />
        <div className={`${FACT_WORDS} sm:min-w-32`}>
          <p className="h-[1.375rem] w-3/4 animate-pulse rounded bg-(--hg-line)" />
          <p className="mt-1.5 h-4 w-1/2 animate-pulse rounded bg-(--hg-line)" />
        </div>
      </li>
    ))}
  </ul>
);

/**
 * The homepage's hero.
 * @param {{
 *   church: object | null,
 *   name: string,
 *   logoUrl?: string | null,
 *   loading?: boolean,
 *   photos: object[],
 *   photosLoading?: boolean,
 * }} props the church's public details (null when unavailable), its `name` (the app's until they load); `loading` while
 *   they're on their way, so the facts keep their room; `photos` are the collage's (none: the church's logo stands in)
 */
const HeroSection = ({ church, name, logoUrl, loading = false, photos, photosLoading = false }) => {
  const facts = churchFacts(church);
  // The collage's button pauses the photos and the glows alike (WCAG 2.2.2).
  const [paused, setPaused] = useState(false);

  return (
    // overflow-clip, not overflow-hidden: the browser can still scroll the inside of a hidden box, and the glows reach past
    // this one, so going to a link in it slid the words up, and they crept back (e2e/layout.spec.js).
    <section aria-labelledby="home-title" className={`${HERO_THEME} relative isolate overflow-clip bg-(--hg-surface)`}>
      {/* Quiet patterns (owner, 2026-12-11: "subtle patterns … modern, beautiful and classy"): a dot grid
          fading out from the top left, two soft glows that drift slowly, and fine rings behind the photos.
          Nothing marks the bottom edge: About carries on in the same colour (owner, 2026-12-11: "blend
          smoothly without any distinction"). */}
      {/* The whole layer fades out before the bottom edge, so no glow is ever cut off there into a line. */}
      <div
        aria-hidden="true"
        data-hero-glows=""
        className={`pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black_55%,transparent_92%)] ${
          paused ? '[&_*]:[animation-play-state:paused]' : ''
        }`}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle,var(--hg-line)_1.2px,transparent_1.2px)] bg-size-[22px_22px] [mask-image:radial-gradient(ellipse_70%_60%_at_15%_20%,black,transparent_75%)]" />
        <div className="absolute -right-48 -top-48 h-176 w-176 animate-glow-float bg-[radial-gradient(closest-side,var(--hg-tint),transparent)] opacity-90 motion-reduce:animate-none" />
        <div className="absolute top-1/3 -left-32 h-120 w-120 animate-glow-float bg-[radial-gradient(closest-side,var(--hg-brand),transparent)] opacity-[0.09] [animation-delay:-9s] motion-reduce:animate-none" />
        <div className="absolute right-[-8rem] top-1/2 hidden h-[44rem] w-[44rem] -translate-y-1/2 rounded-full border border-(--hg-line) [mask-image:linear-gradient(to_bottom,black_60%,transparent)] lg:block" />
        <div className="absolute right-[-2rem] top-1/2 hidden h-[30rem] w-[30rem] -translate-y-1/2 rounded-full border border-dashed border-(--hg-line) [mask-image:linear-gradient(to_bottom,black_60%,transparent)] lg:block" />
      </div>

      <div className={`${CONTAINER} relative grid grid-cols-1 items-center gap-12 pb-16 pt-8 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14 lg:pb-20 lg:pt-6`}>
        {/* Centred on phones and tablets (owner, 2026-12-11), beside the photos from 1024px. */}
        <Motion.div data-hero-intro="" className="text-center lg:text-left" variants={INTRO} initial="hidden" animate="shown">
          <Motion.p variants={RISE} className="inline-flex items-center gap-2 rounded-full bg-(--hg-tint) px-3.5 py-1.5 text-sm font-semibold text-(--hg-brand)">
            <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
              <span className="absolute inset-0 animate-ping rounded-full bg-(--hg-brand) opacity-60 motion-reduce:animate-none" />
              <span className="relative h-2 w-2 rounded-full bg-(--hg-brand)" />
            </span>
            {name}
          </Motion.p>

          <h1 id="home-title" className={`${DISPLAY} mt-6 text-[clamp(2.75rem,min(3vw_+_2rem,4vh_+_2.4rem),5.5rem)] font-extrabold leading-[0.92] text-(--hg-ink)`}>
            {/* The spaces sit between the lines, so the heading reads as words. */}
            <Motion.span variants={RISE} className="block">Where God</Motion.span>{' '}
            <Motion.span variants={RISE} className="block">Meets With</Motion.span>{' '}
            <Motion.span variants={RISE} className="block text-(--hg-brand)">His People</Motion.span>
          </h1>
          <Motion.p variants={RISE} className="mx-auto mt-5 max-w-lg text-lg leading-relaxed text-(--hg-muted) sm:text-xl lg:mx-0">
            {WELCOME}
          </Motion.p>

          <Motion.div variants={RISE}>
            {loading && <FactsPlaceholder />}
            {!loading && facts.length > 0 && (
              <ul className={`mx-auto mt-6 grid max-w-xl grid-cols-1 divide-y divide-(--hg-surface) rounded-3xl bg-(--hg-bg) lg:mx-0 ${facts.length > 1 ? FACT_COLUMNS : ''}`}>
                {facts.map((fact) => (
                  <Fact key={fact.main} icon={fact.icon} label={fact.label}>
                    {fact.main}
                  </Fact>
                ))}
              </ul>
            )}
          </Motion.div>

          <Motion.div variants={RISE} className="mt-6 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
            <a href="#visit" onClick={toSection('visit')} className={`group ${buttonClasses('primary', 'lg')}`}>
              <HeartHandshake className="size-5" aria-hidden="true" />
              Join Our Community
              <ArrowRight className="size-4 transition-transform duration-200 motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
            </a>
            <a href="#about" onClick={toSection('about')} className={`group ${buttonClasses('secondary', 'lg')}`}>
              <Compass className="size-5 transition-transform duration-500 motion-safe:group-hover:rotate-45" aria-hidden="true" />
              Who We Are
            </a>
          </Motion.div>
        </Motion.div>

        <HeroPhotos
          photos={photos}
          // With none, the church's logo stands in: not known until its details are here.
          loading={photosLoading || (loading && photos.length === 0)}
          name={name}
          logoUrl={logoUrl}
          paused={paused}
          onTogglePause={() => setPaused((value) => !value)}
        />
      </div>
    </section>
  );
};

export default memo(HeroSection);
