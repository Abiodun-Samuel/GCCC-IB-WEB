import { Link } from 'react-router';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { formatFullDay } from '@/lib/format/format';
import { SermonLength } from './SermonLength';
import { SermonThumbnail } from './SermonThumbnail';

const ROW = 'relative grid grid-cols-[7rem_1fr] items-start gap-3 sm:grid-cols-[9rem_1fr]';

/**
 * A sermon as a compact row beside the one playing (phase K): a small
 * picture, its title (the whole row opens it) and its day.
 * @param {{ sermon: object }} props
 */
export function SermonRow({ sermon }) {
  return (
    <article className={`${ROW} rounded-control has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-focus`}>
      <div className="relative overflow-hidden rounded-inner">
        <SermonThumbnail thumbnail={sermon.thumbnail} sizes="9rem" className="w-full" />
        <SermonLength seconds={sermon.duration_seconds} />
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="text-ui font-semibold text-ink">
          <Link to={`/sermons/${encodeURIComponent(sermon.video_id)}`} className="wrap-break-word outline-none after:absolute after:inset-0">
            {sermon.title}
          </Link>
        </h3>
        <p className="text-caption text-ink-muted">{formatFullDay(sermon.preached_at, sermon.time_zone)}</p>
      </div>
    </article>
  );
}

/** A row's shape while its list loads. */
export function SermonRowSkeleton() {
  return (
    <div aria-hidden="true" data-sermon-row-skeleton className={ROW}>
      <Skeleton className="aspect-video w-full" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  );
}
