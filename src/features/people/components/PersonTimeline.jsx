import { History } from 'lucide-react';
import { Button } from '@/components/ui/Button/Button';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { IconBadge } from '@/components/ui/IconBadge/IconBadge';
import { Panel } from '@/components/ui/Panel/Panel';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { formatDateTime } from '@/lib/format/format';
import { couldNotLoad } from '@/lib/api/queries';
import { useStatusWords } from '../api/useFollowUpStatuses';
import { useTimeline } from '../api/usePeople';
import { describeEntry } from '../utils/timeline';
import { lookOf } from '../utils/timelineLooks';

const DESCRIPTION = 'Everything that happened, newest first.';

/** Placeholder rows shaped like entries: an icon beside a sentence over a date. */
function TimelineSkeleton() {
  return (
    <ol aria-hidden="true" className="flex flex-col gap-5">
      {[0, 1, 2].map((key) => (
        <li key={key} className="flex gap-3">
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-4 w-full max-w-80" />
            <Skeleton className="h-3.5 w-32" />
          </div>
        </li>
      ))}
    </ol>
  );
}

/**
 * The Timeline card while the person loads: its title and line, the record
 * box's shape (How and Outcome pills, the notes' label, box and hint, "Book
 * the next step", the count and Save), then entries.
 */
export function PersonTimelineSkeleton() {
  return (
    <div aria-hidden="true">
      <Panel icon={History} title="Timeline" description={DESCRIPTION}>
        <div className="flex flex-col gap-5">
          <div data-skeleton-record="" className="flex flex-col gap-4 rounded-control bg-surface-muted p-4">
            {['how', 'outcome'].map((group) => (
              <div key={group} className="flex flex-col gap-1.5">
                <Skeleton className="h-4 w-20" />
                <div className="flex flex-wrap gap-2">
                  {[0, 1, 2, 3].map((pill) => (
                    <Skeleton key={pill} control="md" className="w-28 rounded-full" />
                  ))}
                </div>
              </div>
            ))}
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-3 w-80 max-w-full" />
            </div>
            <Skeleton className="h-5 w-40" />
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-3 w-16" />
              <Skeleton control="md" className="w-20" />
            </div>
          </div>
          <TimelineSkeleton />
        </div>
      </Panel>
    </div>
  );
}

/**
 * Everything that happened to a person, newest first, with "Show older" to
 * load more (people core spec 7.4, 2C item 13). Each entry has its kind's
 * icon on a line down the side, the sentence, when (in the church's zone),
 * and any note as a quote. `children` sits above the entries (the record box).
 * @param {{ personId: string, timeZone: string, children?: React.ReactNode }} props
 */
export function PersonTimeline({ personId, timeZone, children }) {
  const timeline = useTimeline(personId);
  const words = useStatusWords();
  const entries = timeline.data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <Panel icon={History} title="Timeline" description={DESCRIPTION}>
      <div className="flex flex-col gap-5">
        {children}
        {timeline.isPending ? (
          <TimelineSkeleton />
        ) : couldNotLoad(timeline) ? (
          <ErrorState error={timeline.error} onRetry={() => timeline.refetch()} />
        ) : (
          <>
            <ol className="flex flex-col">
              {entries.map((entry, index) => {
                const look = lookOf(entry.kind);
                const last = index === entries.length - 1;
                return (
                  <li key={entry.id} data-kind={entry.kind} className="relative flex gap-3 pb-5 last:pb-0">
                    {/* The line joining each entry to the next. */}
                    {!last && (
                      <span
                        aria-hidden="true"
                        className="absolute top-10 bottom-0 left-[1.125rem] w-px bg-line"
                      />
                    )}
                    <IconBadge icon={look.icon} tone={look.tone} shape="round" />
                    <div className="flex min-w-0 flex-1 flex-col gap-1 pt-1.5">
                      <p className="text-ui text-ink">{describeEntry(entry, timeZone, words)}</p>
                      <time dateTime={entry.occurred_at} className="text-caption text-ink-muted">
                        {formatDateTime(entry.occurred_at, timeZone)}
                      </time>
                      {entry.note && (
                        <blockquote className="mt-1 rounded-inner border-l-2 border-accent bg-surface-muted px-3 py-2 text-ui whitespace-pre-line text-ink wrap-break-word">
                          {entry.note}
                        </blockquote>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
            {timeline.hasNextPage && (
              <Button
                variant="secondary"
                size="sm"
                className="self-start"
                loading={timeline.isFetchingNextPage}
                onClick={() => timeline.fetchNextPage()}
              >
                Show older
              </Button>
            )}
          </>
        )}
      </div>
    </Panel>
  );
}
