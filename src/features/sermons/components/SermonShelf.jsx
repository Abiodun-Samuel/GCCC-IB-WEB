import { useId } from 'react';
import { Link } from '@/components/ui/Link/Link';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { plural } from '@/lib/format/format';
import { SERMON_GRID, SermonCard, SermonCardSkeleton } from './SermonCard';

/**
 * A row of sermons under its name (phase K): the latest, or a playlist with
 * how many sermons it holds, and a way to see them all.
 * @param {{ title: string, count?: number, sermons: object[], seeAll: { to: string, label: string } }} props
 *   `seeAll.label` names the link in full, starting with its visible "See all"
 */
export function SermonShelf({ title, count, sermons, seeAll }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 id={headingId} className="text-section font-semibold wrap-break-word text-ink">
            {title}
          </h2>
          {count !== undefined && <p className="text-caption text-ink-muted">{plural(count, 'sermon', 'sermons')}</p>}
        </div>
        <Link to={seeAll.to} aria-label={seeAll.label} className="text-ui">
          See all
        </Link>
      </div>
      <ul className={SERMON_GRID}>
        {sermons.map((sermon) => (
          <li key={sermon.video_id}>
            <SermonCard sermon={sermon} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A shelf's shape while the library loads: its name, count and See all, and four cards. */
export function SermonShelfSkeleton() {
  return (
    <div aria-hidden="true" data-shelf-skeleton className="flex flex-col gap-4">
      <div data-shelf-heading-skeleton className="flex items-baseline justify-between gap-6">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-20" />
        <Skeleton className="ml-auto h-4 w-14" />
      </div>
      <div className={SERMON_GRID}>
        {Array.from({ length: 4 }, (_, index) => (
          <SermonCardSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}
