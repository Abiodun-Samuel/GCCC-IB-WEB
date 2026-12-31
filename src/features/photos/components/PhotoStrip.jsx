import { useEffect, useRef } from 'react';
import { PhotoButton } from '@/components/ui/PhotoButton/PhotoButton';
import { cn } from '@/lib/cn';
import { photoWords } from '../utils/photoWords';
import { Photo } from './Photo';

/**
 * The viewer's strip of small photos: the open one outlined and kept in the
 * middle, a press goes to another. One stop for the keyboard however many
 * there are (the arrow keys already move between photos), and the focus
 * follows when it's on the strip.
 * @param {{ photos: object[], openId: string, onShow: (id: string) => void }} props
 */
export function PhotoStrip({ photos, openId, onShow }) {
  const strip = useRef(null);

  useEffect(() => {
    const list = strip.current;
    const thumb = list?.querySelector('[aria-current="true"]');
    if (!thumb) return;
    // The strip alone scrolls: scrollIntoView would move the page behind too.
    const middle = thumb.offsetLeft - (list.clientWidth - thumb.offsetWidth) / 2;
    list.scrollTo?.({ left: middle, behavior: 'smooth' });
    if (list.contains(document.activeElement)) thumb.focus({ preventScroll: true });
  }, [openId, photos]);

  return (
    <ul ref={strip} aria-label="All photos" className="relative flex shrink-0 gap-2 overflow-x-auto px-4 py-1.5 [scrollbar-width:none] sm:px-6">
      {photos.map((photo) => {
        const current = photo.id === openId;
        return (
          <li key={photo.id} className="shrink-0 first:ml-auto last:mr-auto">
            <PhotoButton
              label={photoWords(photo)}
              aria-current={current}
              tabIndex={current ? 0 : -1}
              onClick={() => onShow(photo.id)}
              className={cn(
                'block h-12 w-16 overflow-hidden rounded-sm transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-400 sm:h-14 sm:w-19',
                current ? 'outline-2 outline-offset-2 outline-primary-400' : 'opacity-50 hover:opacity-100',
              )}
            >
              <Photo photo={photo} alt="" sizes="76px" className="size-full" />
            </PhotoButton>
          </li>
        );
      })}
    </ul>
  );
}
