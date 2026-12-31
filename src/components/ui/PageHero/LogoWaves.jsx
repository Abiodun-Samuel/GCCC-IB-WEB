import { cn } from '@/lib/cn';

// A wave is long half-waves, down then back up, from its right end (0) out to the left, past any hero's width.
const HALF = 150;
const HALVES = 16;
const SWELL = 34;

/** One wave, drawn from the right, so it flows in from the edge and its head fades out towards the words. */
const WAVE = `M${HALF * HALVES} 0${Array.from({ length: HALVES }, (_, index) => {
  const swell = index % 2 === 0 ? SWELL : -SWELL;
  return `c${-HALF * 0.36} 0 ${-HALF * 0.64} ${swell} ${-HALF} ${swell}`;
}).join('')}`;

/** The mark's four lines, top to bottom: how far down each is, its colour, and when it sets off. */
const LINES = [
  { top: 68, className: 'stroke-mark-red' },
  { top: 118, className: 'stroke-mark-red [animation-delay:160ms]' },
  { top: 168, className: 'stroke-primary-500 [animation-delay:320ms]' },
  { top: 218, className: 'stroke-primary-500 [animation-delay:480ms]' },
];

/**
 * The church's mark, two red waves over two blue, quiet behind a page's
 * heading: thin lines that fade out towards the words, so the heading is
 * read first. They roll in once, slowly, as the page opens, then stay still;
 * with reduced motion they just stand there. Decoration: the header names the church.
 * @param {{ className?: string }} props its place and size; it fills its height and cuts what's past its left edge
 */
export function LogoWaves({ className }) {
  return (
    <svg
      data-logo-waves=""
      aria-hidden="true"
      viewBox={`0 0 ${HALF * HALVES} 320`}
      preserveAspectRatio="xMaxYMid slice"
      fill="none"
      strokeWidth="6"
      className={cn('pointer-events-none mask-l-from-20% mask-l-to-95% opacity-55', className)}
    >
      {LINES.map(({ top, className: line }) => (
        <path
          key={top}
          d={WAVE}
          transform={`translate(0 ${top})`}
          pathLength="1"
          strokeDasharray="1 1"
          className={cn('animate-flow-in motion-reduce:animate-none', line)}
        />
      ))}
    </svg>
  );
}
