import { useMemo } from 'react';
import { PhotoButton } from '@/components/ui/PhotoButton/PhotoButton';
import { cn } from '@/lib/cn';
import { useWallScreen } from '../hooks/useWallScreen';
import { WALL_ROWS, flowRows, tileShape, wallOf, wallShape } from '../utils/photoRows';
import { photoWords } from '../utils/photoWords';
import { Photo } from './Photo';

const GAP = 'gap-1.5 sm:gap-2';
const WALL = `flex w-full flex-col ${GAP}`;
const ROW = `flex min-h-0 ${GAP}`;
const TILE = 'relative min-w-0';
/** Shares a row's width, or a wall's height, in this proportion (times 100: shares adding up to less than 1 leave room unfilled). */
const share = (amount) => ({ flexGrow: amount * 100, flexBasis: 0 });

/** The placeholder's tiles, in rows like the ones to come: landscape and portrait mixed. */
const PLACEHOLDER = {
  wide: [
    [1.5, 0.73, 1.47],
    [1.3, 1, 1.45, 0.72, 1.43],
    [0.7, 1.23, 1.23, 1.24],
  ],
  medium: [
    [1.5, 1.1],
    [1.5, 0.9, 1.5],
    [0.75, 1.45, 0.9],
  ],
  narrow: [[1], [0.75, 1.45], [1.45, 0.75], [1]],
};

/** One photo on the wall: pressed, it opens; pointed at or reached by keyboard, it says what it shows. */
function Tile({ photo, rowShape, onOpen }) {
  const shape = tileShape(photo);
  return (
    <div role="listitem" className={TILE} style={share(shape)}>
      <PhotoButton
        label={photoWords(photo)}
        onClick={(event) => {
          // Safari doesn't focus a button that's clicked, and the viewer gives the focus back to where it was.
          event.currentTarget.focus({ preventScroll: true });
          onOpen(photo.id);
        }}
        className="group block size-full overflow-hidden rounded-sm bg-surface-muted focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-focus"
      >
        <Photo
          photo={photo}
          alt=""
          sizes={`${Math.ceil((shape / rowShape) * 100)}vw`}
          className="absolute inset-0 size-full transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.03]"
        />
        {photo.description && (
          // The button already says these words; here they're for the eye.
          <span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 line-clamp-2 bg-linear-to-t from-stage/85 to-transparent px-4 pt-10 pb-3.5 text-left text-ui text-on-feature opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
          >
            {photo.description}
          </span>
        )}
      </PhotoButton>
    </div>
  );
}

/**
 * The gallery's wall (ADR 0063): photos edge to edge in full rows, each
 * keeping close to its own shape, a tall row, a short one and one between.
 * On the homepage the wall is as tall as its placeholder whatever the photos
 * (the first that fill it), so nothing moves when they arrive. `flowing`
 * shows them all, each row at its photos' own height.
 * @param {{ photos: object[], label: string, onOpen: (id: string) => void, flowing?: boolean, more?: boolean }} props
 *   `label` names the list; `more`: others are still to be loaded, so an unfinished last row waits for them
 */
export function PhotoWall({ photos, label, onOpen, flowing = false, more = false }) {
  const targets = WALL_ROWS[useWallScreen()];
  const wall = useMemo(
    () => (flowing ? { rows: flowRows(photos, targets, { more }), shape: null } : wallOf(photos, targets)),
    [photos, targets, flowing, more],
  );

  return (
    <div role="list" aria-label={label} data-photo-wall="" className={WALL} style={wall.shape ? { aspectRatio: wall.shape } : undefined}>
      {wall.rows.map((row) => {
        const filled = row.photos.reduce((sum, photo) => sum + tileShape(photo), 0);
        return (
          <div
            key={row.photos[0].id}
            role="none"
            data-photo-row=""
            className={ROW}
            style={wall.shape ? share(1 / row.shape) : { aspectRatio: row.shape }}
          >
            {row.photos.map((photo) => (
              <Tile key={photo.id} photo={photo} rowShape={row.shape} onOpen={onOpen} />
            ))}
            {!row.full && <div role="none" className="min-w-0" style={share(row.shape - filled)} />}
          </div>
        );
      })}
    </div>
  );
}

/** The wall while its photos load: the same size, and rows like those to come. */
export function PhotoWallSkeleton() {
  const screen = useWallScreen();
  const targets = WALL_ROWS[screen];
  return (
    <div aria-hidden="true" data-photo-wall="" className={WALL} style={{ aspectRatio: wallShape(targets) }}>
      {PLACEHOLDER[screen].map((tiles, row) => (
        <div key={row} data-photo-row="" className={ROW} style={share(1 / targets[row])}>
          {tiles.map((shape, tile) => (
            <div key={tile} className={cn(TILE, 'animate-pulse rounded-sm bg-skeleton')} style={share(shape)} />
          ))}
        </div>
      ))}
    </div>
  );
}
