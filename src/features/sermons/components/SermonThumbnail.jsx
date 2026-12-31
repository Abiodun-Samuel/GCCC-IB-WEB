import { MonitorPlay } from 'lucide-react';
import { cn } from '@/lib/cn';

/**
 * A sermon's picture from YouTube (https://i.ytimg.com, the one address the
 * security policy allows them from), cropped to 16:9: YouTube's 4:3 sizes
 * carry black bands that object-cover trims. A quiet tile when there's none.
 * Decoration beside the sermon's own words, so it has no alt text.
 * @param {{
 *   thumbnail: { src: string, srcset: string, width: number, height: number } | null,
 *   sizes: string,
 *   className?: string,
 *   priority?: boolean,
 * }} props `priority`: the page's main picture (loaded at once, not lazily)
 */
export function SermonThumbnail({ thumbnail, sizes, className, priority = false }) {
  if (!thumbnail) {
    return (
      <div aria-hidden="true" className={cn('flex aspect-video items-center justify-center bg-accent-soft text-accent', className)}>
        <MonitorPlay className="size-8 opacity-70" />
      </div>
    );
  }
  return (
    <img
      src={thumbnail.src}
      srcSet={thumbnail.srcset}
      sizes={sizes}
      width={thumbnail.width}
      height={thumbnail.height}
      alt=""
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      className={cn('aspect-video bg-surface-muted object-cover', className)}
    />
  );
}
