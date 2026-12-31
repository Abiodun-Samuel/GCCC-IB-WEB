import { ChevronLeft, ChevronRight, Share, X } from 'lucide-react';
import { useEffect, useEffectEvent, useState } from 'react';
import { Dialog, Modal, ModalOverlay } from 'react-aria-components';
import { Button } from '@/components/ui/Button/Button';
import { Spinner } from '@/components/ui/Spinner/Spinner';
import { cn } from '@/lib/cn';
import { photoWords } from '../utils/photoWords';
import { sharePhoto } from '../utils/sharePhoto';
import { PhotoStage } from './PhotoStage';
import { PhotoStrip } from './PhotoStrip';

/** More photos are asked for once this few are left. */
const NEARLY_OUT = 5;
/** How long "Link copied" stays. */
const NOTE_MS = 3000;

const ROUND = 'rounded-full bg-on-feature/10';
const FADE = 'data-[entering]:animate-fade-in data-[exiting]:animate-fade-in data-[exiting]:[animation-direction:reverse] data-[exiting]:[animation-fill-mode:forwards]';

const twoDigits = (number) => String(number).padStart(2, '0');

/** Shares the open photo, then says so for a moment where the device's own menu hasn't. */
function ShareButton({ photo }) {
  const [note, setNote] = useState(null);

  useEffect(() => {
    if (!note) return undefined;
    const timer = setTimeout(() => setNote(null), NOTE_MS);
    return () => clearTimeout(timer);
  }, [note]);

  return (
    <div className="relative">
      <Button variant="feature-outline" size="icon" aria-label="Share this photo" className={ROUND} onClick={async () => setNote(await sharePhoto(photo))}>
        <Share className="size-5" aria-hidden="true" />
      </Button>
      <p
        role="status"
        className={cn('absolute top-full right-0 z-10 mt-2 w-max max-w-60 rounded-control bg-on-feature px-3 py-1.5 text-ui font-medium text-stage', !note && 'sr-only')}
      >
        {note}
      </p>
    </div>
  );
}

/** An arrow to the photo before or after: at an end it stays, dimmed, so the keyboard's place isn't lost. */
function Arrow({ label, icon: Icon, onMove, className }) {
  return (
    <Button
      variant="feature-outline"
      size="icon"
      aria-label={label}
      aria-disabled={onMove ? undefined : 'true'}
      onClick={onMove}
      className={cn('absolute top-1/2 z-10 hidden -translate-y-1/2 sm:inline-flex', ROUND, !onMove && 'cursor-default opacity-40', className)}
    >
      <Icon className="size-5" aria-hidden="true" />
    </Button>
  );
}

/**
 * A photo by itself, over everything (ADR 0063): as large as fits on near
 * black, how far along it is, its words, and the others in a strip. Moved
 * with a swipe, the arrows, the arrow keys or the strip; closed with Escape,
 * the close button or Back.
 * @param {{
 *   photos: object[],
 *   total: number,
 *   openId: string | null,
 *   onShow: (id: string) => void,
 *   onClose: () => void,
 *   onNearlyOut?: () => void,
 * }} props `openId` null closes it; one not among `photos` yet shows it's on its way. `total`: how many there are,
 *   loaded or not; `onNearlyOut` asks for more of them (left out once they're all there)
 */
export function PhotoLightbox({ photos, total, openId, onShow, onClose, onNearlyOut }) {
  // The last one open stays on screen while the viewer fades out.
  const [shownId, setShownId] = useState(openId);
  if (openId && openId !== shownId) setShownId(openId);

  const index = photos.findIndex((photo) => photo.id === shownId);
  const photo = photos[index];
  const to = (neighbour) => (photo && neighbour ? () => onShow(neighbour.id) : undefined);
  const onPrevious = to(photos[index - 1]);
  const onNext = to(photos[index + 1]);

  const isOpen = openId !== null;
  const onKeyDown = useEffectEvent((event) => {
    const move = { ArrowLeft: onPrevious, ArrowRight: onNext }[event.key];
    if (!move) return;
    event.preventDefault();
    move();
  });
  useEffect(() => {
    if (!isOpen) return undefined;
    const listener = (event) => onKeyDown(event);
    document.addEventListener('keydown', listener);
    return () => document.removeEventListener('keydown', listener);
  }, [isOpen]);

  const nearlyOut = isOpen && photo !== undefined && index >= photos.length - NEARLY_OUT;
  useEffect(() => {
    if (nearlyOut) onNearlyOut?.();
  }, [nearlyOut, onNearlyOut]);

  return (
    <ModalOverlay isOpen={isOpen} onOpenChange={(open) => !open && onClose()} className={`fixed inset-0 z-50 bg-stage text-on-feature ${FADE}`}>
      <Modal className="size-full">
        <Dialog aria-label="Photos" className="flex h-dvh flex-col gap-2 outline-none pt-[env(safe-area-inset-top)] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="flex shrink-0 items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <p aria-hidden="true" className="text-control font-semibold tabular-nums">
              {photo && `${twoDigits(index + 1)} / ${twoDigits(total)}`}
            </p>
            <div className="flex gap-2.5">
              {photo && <ShareButton key={photo.id} photo={photo} />}
              <Button variant="feature-outline" size="icon" aria-label="Close" className={ROUND} onClick={onClose}>
                <X className="size-5" aria-hidden="true" />
              </Button>
            </div>
          </div>

          {photo ? (
            <>
              <div className="relative flex min-h-0 flex-1 flex-col">
                <PhotoStage photos={photos} index={index} onNext={onNext} onPrevious={onPrevious} />
                <Arrow label="Previous photo" icon={ChevronLeft} onMove={onPrevious} className="left-6" />
                <Arrow label="Next photo" icon={ChevronRight} onMove={onNext} className="right-6" />
              </div>
              {/* Two lines' room whatever the words, so the photo keeps its size from one to the next. */}
              <p aria-hidden="true" className="mx-auto line-clamp-2 min-h-10 max-w-2xl shrink-0 px-4 text-center text-ui text-on-feature-muted">
                {photo.description}
              </p>
              <p className="sr-only" aria-live="polite">
                {`Photo ${index + 1} of ${total}: ${photoWords(photo)}`}
              </p>
              <PhotoStrip photos={photos} openId={photo.id} onShow={onShow} />
            </>
          ) : (
            <div className="grid flex-1 place-items-center">
              <Spinner label="Loading the photo" className="text-on-feature-muted" />
            </div>
          )}
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
