import { MonitorPlay, SearchX } from 'lucide-react';
import { useId, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Button } from '@/components/ui/Button/Button';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { PageBody, PageHero } from '@/components/ui/PageHero/PageHero';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { usePageTitle } from '@/hooks/usePageTitle';
import { couldNotLoad } from '@/lib/api/queries';
import { plural } from '@/lib/format/format';
import { useSermonDays, useSermons, useSermonShelves } from '../api/useSermons';
import { SERMON_GRID, SermonCard, SermonCardSkeleton } from '../components/SermonCard';
import { SermonFilters } from '../components/SermonFilters';
import { SermonShelf, SermonShelfSkeleton } from '../components/SermonShelf';
import { filtersFrom, isFiltered, NO_FILTERS } from '../utils/sermonFilters';

const LATEST = 4;

/** The filters in the address; clearing them also empties the search box. */
function useFilterParams() {
  const [params, setParams] = useSearchParams();
  const [resets, setResets] = useState(0);
  const set = (key, value) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(key, value);
        else next.delete(key);
        // A month is a month of a year.
        if (key === 'year' && !value) next.delete('month');
        return next;
      },
      { replace: true },
    );
  const clear = () => {
    setParams(new URLSearchParams(), { replace: true });
    setResets((count) => count + 1);
  };
  return { filters: filtersFrom(params), set, clear, resets };
}

/**
 * No filter: the newest four, then each day group's shelf (phase S), then each
 * playlist's shelf, the most recently active first.
 */
function Library() {
  const latest = useSermons(NO_FILTERS);
  const days = useSermonDays();
  const shelves = useSermonShelves();

  if (latest.isPending || days.isPending || shelves.isPending) {
    return (
      <div className="flex flex-col gap-12">
        {Array.from({ length: 3 }, (_, index) => (
          <SermonShelfSkeleton key={index} />
        ))}
      </div>
    );
  }
  if (couldNotLoad(latest)) return <ErrorState error={latest.error} onRetry={() => latest.refetch()} />;
  if (couldNotLoad(days)) return <ErrorState error={days.error} onRetry={() => days.refetch()} />;
  if (couldNotLoad(shelves)) return <ErrorState error={shelves.error} onRetry={() => shelves.refetch()} />;

  const newest = latest.data.pages[0].data.slice(0, LATEST);
  if (newest.length === 0) {
    return (
      <EmptyState
        icon={MonitorPlay}
        title="No sermons yet"
        description="Sermons from the church’s YouTube channel show here once they’re fetched."
      />
    );
  }
  return (
    <div className="flex flex-col gap-12">
      <SermonShelf title="Latest" sermons={newest} seeAll={{ to: '?show=all', label: 'See all sermons, newest first' }} />
      {days.data.map((shelf) => (
        <SermonShelf
          key={shelf.day}
          title={shelf.label}
          count={shelf.count}
          sermons={shelf.sermons}
          seeAll={{ to: `?day=${encodeURIComponent(shelf.day)}`, label: `See all ${shelf.label}` }}
        />
      ))}
      {shelves.data.pages
        .flatMap((page) => page.data)
        .map((shelf) => (
          <SermonShelf
            key={shelf.group.id}
            title={shelf.group.title}
            count={shelf.group.count}
            sermons={shelf.sermons}
            seeAll={{ to: `?group=${encodeURIComponent(shelf.group.id)}`, label: `See all in ${shelf.group.title}` }}
          />
        ))}
      {shelves.hasNextPage && (
        <div className="flex justify-center">
          <Button variant="secondary" loading={shelves.isFetchingNextPage} onClick={() => shelves.fetchNextPage()}>
            Show more playlists
          </Button>
        </div>
      )}
    </div>
  );
}

/**
 * The sermons a filter finds, newest first, 12 at a time.
 * @param {{ filters: ReturnType<typeof filtersFrom>, onClear: () => void }} props
 */
function Results({ filters, onClear }) {
  const sermons = useSermons(filters);
  const headingId = useId();

  if (sermons.isPending) {
    return (
      <div aria-hidden="true" className="flex flex-col gap-5">
        <div data-results-heading-skeleton className="flex items-center justify-between gap-3">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-8 w-28" />
        </div>
        <div className={SERMON_GRID}>
          {Array.from({ length: 12 }, (_, index) => (
            <SermonCardSkeleton key={index} />
          ))}
        </div>
      </div>
    );
  }
  if (couldNotLoad(sermons)) return <ErrorState error={sermons.error} onRetry={() => sermons.refetch()} />;

  const total = sermons.data.pages[0].meta.total;
  if (total === 0) {
    return (
      <EmptyState
        icon={SearchX}
        title="No sermons match"
        description="Try other words, another playlist, another day or another year."
        action={
          <Button variant="secondary" onClick={onClear}>
            Clear filters
          </Button>
        }
      />
    );
  }
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={headingId} className="text-section font-semibold text-ink">
          {plural(total, 'sermon', 'sermons')}
        </h2>
        <Button variant="ghost" size="sm" onClick={onClear}>
          Clear filters
        </Button>
      </div>
      <ul aria-label="Sermons found" className={SERMON_GRID}>
        {sermons.data.pages
          .flatMap((page) => page.data)
          .map((sermon) => (
            <li key={sermon.video_id}>
              <SermonCard sermon={sermon} />
            </li>
          ))}
      </ul>
      {sermons.hasNextPage && (
        <div className="flex justify-center">
          <Button variant="secondary" loading={sermons.isFetchingNextPage} onClick={() => sermons.fetchNextPage()}>
            Load more
          </Button>
        </div>
      )}
    </section>
  );
}

/**
 * The church's sermons for everyone (owner, 2026-12-11, item 8: "carefully
 * and thoroughly arranged and grouped … with appropriate filters"), in the
 * homepage's frame: unfiltered, the latest, a shelf per day group (phase S)
 * and a shelf per playlist; with a filter, everything it finds.
 */
export function SermonsPage() {
  usePageTitle('Sermons');
  const { filters, set, clear, resets } = useFilterParams();

  return (
    <main id="main">
      <PageHero
        title="Sermons"
        intro="Messages from the church’s services, kept by day and by playlist. Search them, or choose a day, a year and a month."
      />
      <PageBody>
        <SermonFilters filters={filters} onChange={set} searchKey={resets} />
        <div className="mt-10">{isFiltered(filters) ? <Results filters={filters} onClear={clear} /> : <Library />}</div>
      </PageBody>
    </main>
  );
}
