import { memo } from 'react';
import { Link } from '@/components/ui/Link/Link';
import { TextSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { ABOUT_PATH } from '@/features/about';
import { BRAND } from '@/features/homepage/components/shared/AnimatedBackground';
import Reveal from '@/features/homepage/components/shared/Reveal';
import { PLAN, storyOf } from '@/features/homepage/utils/churchWords';

const PRIMARY_GHOST = 'rgba(17,155,214,0.055)';
const PRIMARY_STROKE = 'rgba(17,155,214,0.07)';

// About 110 units a letter at this size and weight: the box widens with a longer name, so it shrinks to fit instead of clipping.
const LETTER_WIDTH = 110;

const GhostWatermark = memo(({ text }) => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute bottom-16 left-0 right-0 select-none overflow-hidden"
  >
    <svg
      viewBox={`0 0 ${Math.max(800, text.length * LETTER_WIDTH)} 160`}
      preserveAspectRatio="xMidYMid meet"
      className="w-full"
      xmlns="http://www.w3.org/2000/svg"
    >
      <text
        x="50%"
        y="88%"
        textAnchor="middle"
        dominantBaseline="auto"
        fontWeight="900"
        fontSize="170"
        letterSpacing="-4"
        fill={PRIMARY_GHOST}
        stroke={PRIMARY_STROKE}
        strokeWidth="0.4"
      >
        {text}
      </text>
    </svg>
  </div>
));
GhostWatermark.displayName = 'About.GhostWatermark';

/**
 * The church's story (its own "about" from Church details, else the old site's
 * words with its name), where it's going, and the way to the About page (ADR
 * 0068); its short form is the faint watermark behind. Neither the story nor
 * the watermark shows until the church's details are here, so neither changes.
 * @param {{ name: string, shortName: string, about?: string | null, loading?: boolean }} props
 */
const TextPanel = memo(({ name, shortName, about, loading = false }) => (
  <div className="relative min-w-0 overflow-clip">
    {!loading && <GhostWatermark text={shortName} />}
    <div className="relative z-10 flex flex-col gap-6">
      <Reveal
        as="h3"
        className="max-w-lg text-3xl font-bold leading-tight tracking-tight text-gray-900 sm:text-4xl dark:text-white"
      >
        Where <span style={{ color: BRAND }}>Love</span>,{' '}
        <span style={{ color: BRAND }}>Family</span> &amp;{' '}
        <span style={{ color: BRAND }}>Kingdom</span> converge.
      </Reveal>

      {loading && <TextSkeleton data-story-skeleton="" widths={['w-full', 'w-11/12', 'w-3/5']} bar="h-4" className="text-base leading-relaxed" />}
      {!loading &&
        storyOf({ name, about }).map((paragraph, index) => (
          <Reveal
            key={index}
            as="p"
            delay={0.1 + index * 0.08}
            className="text-base leading-relaxed text-gray-600 dark:text-gray-400"
          >
            {paragraph}
          </Reveal>
        ))}

      <Reveal delay={0.26} className="pl-4" style={{ borderLeft: `2px solid ${BRAND}` }}>
        <p className="text-lg font-semibold text-gray-700 dark:text-white">{PLAN}</p>
      </Reveal>

      <Reveal delay={0.34}>
        <Link variant="button" buttonVariant="secondary" to={ABOUT_PATH}>
          More about us
        </Link>
      </Reveal>
    </div>
  </div>
));
TextPanel.displayName = 'About.TextPanel';

export default TextPanel;
