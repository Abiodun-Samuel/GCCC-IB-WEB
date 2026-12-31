import { memo, useMemo, useRef } from 'react';
import { Pause, Play } from 'lucide-react';
import { motion as Motion, useInView } from 'framer-motion';
import { Button } from '@/components/ui/Button/Button';
import { EASE_OUT } from '@/features/homepage/components/shared/motion';
import { LogoTile } from '@/features/homepage/components/shared/LogoTile';
import { heroColumns, heroShape } from '@/features/homepage/utils/heroColumns';
import { Photo } from '@/features/photos';
import { useMediaQuery } from '@/hooks/useMediaQuery';

// Two columns on phones (the third from 640px), so the photos stay large enough to read.
const COLUMN_SHOWN = ['flex', 'flex', 'hidden sm:flex'];
const COLUMN_OFFSETS = ['mt-10 sm:mt-14', 'mt-0', 'mt-16 sm:mt-24'];
// Owner, 2026-12-11: "animate the images … make them come to life". Each column
// drifts at its own pace, the middle one the other way, so the wall of faces
// moves like a crowd rather than a conveyor.
const DRIFT = ['animate-drift-up', 'animate-drift-down', 'animate-drift-up'];
/** How long each column takes to pass one tile, in seconds: more photos drift for longer, not faster. */
const SECONDS_A_TILE = [18, 22, 20];
const PHOTO_SIZES = '(max-width: 639px) 46vw, (max-width: 1023px) 31vw, 16vw';
// The gap sits under each photo (not between them), so a column's two sets are
// exactly the same height and moving by half of it loops without a seam.
const SPACING = 'pb-2.5 sm:pb-4';

/** The tiles' shapes while there are no photos in them. */
const EMPTY_COLUMNS = [
  [1.5, 0.75, 0.8, 1.5, 0.75],
  [0.75, 1.5, 0.75, 1, 0.8],
  [1.5, 0.75, 1, 0.8, 0.75],
];

/** One tile: a photo, its copy (hidden from screen readers), the logo in its place, or nothing yet while they load. */
const Tile = ({ shape, children }) => (
  <div className={SPACING}>
    <div className="relative overflow-hidden rounded-2xl bg-(--hg-line) sm:rounded-[1.75rem]" style={{ aspectRatio: shape }}>
      {children}
    </div>
  </div>
);

/** `shown`: whether this screen has the column at all. */
const photoTiles = (column, { first, shown }) =>
  [...column, ...column].map((photo, index, all) => {
    const copy = all.indexOf(photo) !== index;
    // Chrome doesn't notice a photo waiting to be scrolled to that drifts into view instead, so none of them wait.
    const load = shown ? 'soon' : 'near';
    return (
      <Tile key={`${photo.id}-${index}`} shape={heroShape(photo)}>
        <Photo
          photo={photo}
          sizes={PHOTO_SIZES}
          load={first && index === 0 ? 'first' : load}
          alt={copy ? '' : undefined}
          className="absolute inset-0 size-full transition-transform duration-700 ease-out motion-safe:hover:scale-[1.04]"
        />
      </Tile>
    );
  });

const emptyTiles = (shapes, content) =>
  [...shapes, ...shapes].map((shape, index) => (
    <Tile key={index} shape={shape}>
      {content}
    </Tile>
  ));

/**
 * The hero's living collage of the dashboard's photos (ADR 0063). Each column
 * holds its photos twice (the copies hidden from screen readers) and drifts up
 * or down, pausing while the pointer rests on it or the hero is off screen,
 * and standing still under reduced motion. Its own button pauses it for
 * anyone, by touch or keyboard (WCAG 2.2.2: moving content can be paused). On
 * load the columns rise and fade in, one by one. With no photos the church's
 * logo takes their places; while they load, the same tiles wait empty.
 * @param {{
 *   photos: object[],
 *   loading: boolean,
 *   name: string,
 *   logoUrl?: string | null,
 *   paused: boolean,
 *   onTogglePause: () => void,
 * }} props
 */
const HeroPhotos = ({ photos, loading, name, logoUrl, paused, onTogglePause }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { margin: '200px' });
  const threeColumns = useMediaQuery('(min-width: 640px)');
  const columns = useMemo(() => (photos.length > 0 ? heroColumns(photos) : null), [photos]);

  const still = paused || !inView;
  const placeholder = loading ? (
    <span className="absolute inset-0 animate-pulse bg-(--hg-tint)" />
  ) : (
    <LogoTile name={name} logoUrl={logoUrl} size="sm" className="absolute inset-0" />
  );

  return (
    <div className="relative">
      <div
        ref={ref}
        data-hero-collage=""
        // A marked moving region: the responsive check knows its photos run past the frame on purpose.
        data-scrolls=""
        className="group/collage relative flex h-[28rem] items-start gap-2.5 overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_10%,black_86%,transparent)] sm:h-[36rem] sm:gap-4 lg:h-[min(44rem,calc(100dvh-8rem))]"
      >
        {EMPTY_COLUMNS.map((empty, i) => (
          <Motion.div
            key={i}
            data-hero-column=""
            className={`${COLUMN_SHOWN[i]} min-w-0 flex-1 flex-col ${COLUMN_OFFSETS[i]}`}
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.25 + i * 0.12, ease: EASE_OUT }}
          >
            <div
              data-hero-track=""
              className={`${DRIFT[i]} flex flex-col will-change-transform group-hover/collage:[animation-play-state:paused] motion-reduce:animate-none ${
                still ? '[animation-play-state:paused]' : ''
              }`}
              style={{ animationDuration: `${SECONDS_A_TILE[i] * (columns?.[i] ?? empty).length}s` }}
            >
              {/* The middle column's first photo is the page's first: it alone loads ahead of the rest. */}
              {columns ? photoTiles(columns[i], { first: i === 1, shown: i < 2 || threeColumns }) : emptyTiles(empty, placeholder)}
            </div>
          </Motion.div>
        ))}
      </div>
      {/* Outside the faded frame, so it's always clear; gone under reduced motion, where nothing moves. */}
      <Button
        variant="secondary"
        size="icon"
        aria-pressed={paused}
        aria-label="Pause the moving photos"
        onClick={onTogglePause}
        className="absolute right-2 top-2 z-10 rounded-full shadow-md motion-reduce:hidden"
      >
        {paused ? <Play className="size-5" aria-hidden="true" /> : <Pause className="size-5" aria-hidden="true" />}
      </Button>
    </div>
  );
};

export default memo(HeroPhotos);
