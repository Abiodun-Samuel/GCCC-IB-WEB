import { useSwipe } from '../hooks/useSwipe';
import { Photo } from './Photo';

/** The photo as large as fits, never larger than itself, over its small copy (already loaded) until it arrives. */
function FittedPhoto({ photo, current }) {
  const shape = photo.width / photo.height;
  return (
    <div className="relative" style={{ aspectRatio: shape, width: `min(100cqw, 100cqh * ${shape}, ${photo.width}px)` }}>
      <Photo photo={photo} alt="" sizes="64px" className="absolute inset-0 size-full object-contain" />
      <Photo photo={photo} alt={current ? undefined : ''} sizes="100vw" className="absolute inset-0 size-full object-contain" />
    </div>
  );
}

/**
 * Where the open photo shows, with the ones beside it waiting on either side:
 * ready before they're asked for, and following a finger that swipes.
 * @param {{ photos: object[], index: number, onNext?: () => void, onPrevious?: () => void }} props
 */
export function PhotoStage({ photos, index, onNext, onPrevious }) {
  const swipe = useSwipe({ onNext, onPrevious });
  const near = photos.slice(Math.max(0, index - 1), index + 2);

  return (
    <div data-photo-stage="" className="group/stage relative min-h-0 flex-1 touch-pan-y touch-pinch-zoom overflow-hidden select-none" {...swipe}>
      {near.map((photo) => {
        const place = photos.indexOf(photo) - index;
        return (
          <div
            key={photo.id}
            aria-hidden={place !== 0}
            className="absolute inset-0 px-2 transition-transform duration-300 ease-out group-data-dragging/stage:transition-none motion-reduce:transition-none sm:px-20"
            style={{ transform: `translate3d(calc(${place * 100}% + var(--drag, 0px)), 0, 0)` }}
          >
            <div className="grid size-full place-items-center [container-type:size]">
              <FittedPhoto photo={photo} current={place === 0} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
