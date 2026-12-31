import { Link } from 'react-router';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { cn } from '@/lib/cn';
import { formatFullDay } from '@/lib/format/format';
import { SermonLength } from './SermonLength';
import { SermonThumbnail } from './SermonThumbnail';

const CARD = 'relative flex flex-col overflow-hidden rounded-control border border-line bg-surface shadow-sm';
const SIZES = '(min-width: 1280px) 18rem, (min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw';

/**
 * A sermon as a card (phase K): its picture with its length, its title (the
 * whole card opens its page), its day and its playlist.
 * @param {{ sermon: object }} props
 */
export function SermonCard({ sermon }) {
  return (
    <article className={cn(CARD, 'h-full transition-shadow duration-200 hover:shadow-md has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-focus')}>
      <div className="relative">
        <SermonThumbnail thumbnail={sermon.thumbnail} sizes={SIZES} className="w-full" />
        <SermonLength seconds={sermon.duration_seconds} />
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <h3 className="text-ui font-semibold text-ink">
          {/* The whole card opens the sermon; its focus shows as the card's ring. */}
          <Link to={`/sermons/${encodeURIComponent(sermon.video_id)}`} className="wrap-break-word outline-none after:absolute after:inset-0">
            {sermon.title}
          </Link>
        </h3>
        <p className="text-caption text-ink-muted">{formatFullDay(sermon.preached_at, sermon.time_zone)}</p>
        {sermon.group && <p className="text-caption wrap-break-word text-ink-subtle">{sermon.group.title}</p>}
      </div>
    </article>
  );
}

/** A card's shape while a list loads: its picture, title and two lines. */
export function SermonCardSkeleton() {
  return (
    <div aria-hidden="true" data-sermon-card-skeleton className={CARD}>
      <Skeleton className="aspect-video w-full rounded-none" />
      <div className="flex flex-col gap-2 p-4">
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-2/5" />
      </div>
    </div>
  );
}

/** The grid sermon cards sit in: one column on phones, up to four on wide screens. */
export const SERMON_GRID = 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';
