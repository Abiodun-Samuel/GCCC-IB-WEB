import { CalendarDays } from 'lucide-react';
import { cn } from '@/lib/cn';
import { ChosenPicture } from './ChosenPicture';

/**
 * An event's picture at the size the page needs (the browser picks from its
 * widths), one chosen on the device and not yet up (drawn from its
 * `bitmap`), or a quiet calendar tile when it has none. Decoration beside
 * the event's own words, so it has no alt text of its own.
 * @param {{
 *   image: { src: string, srcset: string, width: number, height: number } | { bitmap: ImageBitmap } | null,
 *   sizes: string,
 *   className?: string,
 *   priority?: boolean,
 * }} props `priority`: the page's main picture (loaded at once, not lazily)
 */
export function EventCover({ image, sizes, className, priority = false }) {
  if (!image) {
    return (
      <div aria-hidden="true" className={cn('flex items-center justify-center bg-accent-soft text-accent', className)}>
        <CalendarDays className="size-8 opacity-70" />
      </div>
    );
  }
  if (image.bitmap) return <ChosenPicture bitmap={image.bitmap} className={className} />;
  return (
    <img
      src={image.src}
      srcSet={image.srcset}
      sizes={sizes}
      width={image.width}
      height={image.height}
      alt=""
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      className={cn('bg-surface-muted object-cover', className)}
    />
  );
}
