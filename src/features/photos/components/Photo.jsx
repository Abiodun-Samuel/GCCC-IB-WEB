import { cn } from '@/lib/cn';
import { photoWords } from '../utils/photoWords';

/**
 * When a photo loads: `first`, ahead of everything (the page's first photo,
 * and only that); `soon`, at once but after the rest of the page, for one
 * that comes into view by itself; `near`, only as somebody scrolls to it.
 */
const LOAD = {
  first: { loading: 'eager', fetchPriority: 'high' },
  soon: { loading: 'eager', fetchPriority: 'low' },
  near: { loading: 'lazy', fetchPriority: 'auto' },
};

/**
 * One of the website's photos (ADR 0063), in the size its place needs. Its
 * width and height are always set, so its room is kept before it arrives,
 * and where it's cut to fit, the part chosen in the dashboard stays in view.
 * @param {{
 *   photo: { description: string | null, src: string, srcset: string, width: number, height: number, focus: { x: number, y: number } },
 *   sizes: string,
 *   alt?: string,
 *   load?: 'first' | 'soon' | 'near',
 *   className?: string,
 * } & React.ComponentProps<'img'>} props `sizes`: how wide it's shown; `alt=""` where the words are beside it
 */
export function Photo({ photo, sizes, alt = photoWords(photo), load = 'near', className, ...props }) {
  return (
    <img
      // Before `src`: a browser starts on an address as soon as it's set, and must know these by then.
      {...LOAD[load]}
      decoding="async"
      sizes={sizes}
      srcSet={photo.srcset}
      src={photo.src}
      alt={alt}
      aria-hidden={alt === '' || undefined}
      width={photo.width}
      height={photo.height}
      draggable={false}
      className={cn('object-cover', className)}
      style={{ objectPosition: `${photo.focus.x}% ${photo.focus.y}%` }}
      {...props}
    />
  );
}
