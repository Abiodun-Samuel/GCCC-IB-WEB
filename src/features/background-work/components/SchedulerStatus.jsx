import { CircleCheck, Clock, TriangleAlert } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { StatusStrip } from '@/components/ui/StatusStrip/StatusStrip';
import { useNow } from '@/hooks/useNow';
import { formatRelativeTime } from '@/lib/format/format';
import { shortMoment } from '../utils/when';

const CRON = 'Check the cron job in hPanel.';
/**
 * A named part of the page, not a live message: "last ran 2 minutes ago"
 * changes every minute, and the page refreshes every 30 seconds.
 */
const LABEL = 'Scheduler status';

/**
 * Whether the scheduler is running (ADR 0057): it starts every minute from
 * the cron job, so 3 minutes without it means the cron job isn't working.
 * A strip (design A): green while it runs, amber once it stops.
 * @param {{ scheduler: { last_ran_at: string | null, running: boolean }, timeZone: string }} props
 */
export function SchedulerStatus({ scheduler, timeZone }) {
  const now = useNow();
  const { last_ran_at: lastRan, running } = scheduler;

  if (running) {
    return (
      <StatusStrip tone="success" icon={CircleCheck} label={LABEL}>
        The scheduler last ran {formatRelativeTime(lastRan, now)}.
      </StatusStrip>
    );
  }
  const words = lastRan
    ? `The scheduler hasn’t run since ${shortMoment(lastRan, timeZone)}. ${CRON}`
    : `The scheduler hasn’t run yet. ${CRON}`;
  return (
    <StatusStrip tone="warning" icon={TriangleAlert} label={LABEL}>
      {words}
    </StatusStrip>
  );
}

/** The strip while the page loads: the same strip, its one line a bar, so the loaded one takes its room. */
export function SchedulerStatusSkeleton() {
  return (
    <div data-skeleton-scheduler="" aria-hidden="true">
      <StatusStrip icon={Clock}>
        <Skeleton as="span" className="inline-block h-3.5 w-64 max-w-full align-middle" />
      </StatusStrip>
    </div>
  );
}
