import { Route } from 'lucide-react';
import { Link } from 'react-router';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Panel } from '@/components/ui/Panel/Panel';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { FIRST_TIMERS_PATH, useStatusWords } from '@/features/people';
import { couldNotLoad } from '@/lib/api/queries';
import { cn } from '@/lib/cn';
import { formatCount, plural } from '@/lib/format/format';
import { useFollowUpOverview } from '../api/useLeaderHome';
import { CONTROL_ROW } from '@/components/ui/controlSize';

const ROW_LINK =
  `flex items-center justify-between gap-3 rounded-inner text-ui text-ink transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-focus ${CONTROL_ROW}`;

/**
 * One count as a row linking to First timers with exactly those first
 * timers (phase O). The link is named by what it shows ("Not contacted 3"), so a
 * voice user can say what they see (WCAG 2.5.3, label in name).
 * @param {{ label: string, count: number, to: string, warn?: boolean }} props
 */
function CountRow({ label, count, to, warn = false }) {
  return (
    <li className="border-t border-line first:border-t-0">
      <Link to={to} className={ROW_LINK}>
        <span className="min-w-0 wrap-break-word">{label}</span>{' '}
        <span
          className={cn('font-semibold tabular-nums', warn && count > 0 ? 'text-warning-ink' : 'text-ink')}
        >
          {formatCount(count)}
        </span>
      </Link>
    </li>
  );
}

/** A titled list in the panel. */
function Part({ title, children }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <h3 className="text-caption font-medium text-ink-muted">{title}</h3>
      {children}
    </div>
  );
}

/** The panel's shape while it loads: 6 statuses, 4 things needing attention, 3 people. */
function OverviewSkeleton() {
  const rows = (count, marker) =>
    Array.from({ length: count }, (_, index) => (
      <div
        key={index}
        {...{ [marker]: '' }}
        className={`flex items-center justify-between gap-3 ${CONTROL_ROW}`}
      >
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-4 w-6" />
      </div>
    ));
  return (
    <div aria-hidden="true" className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
      <Part title="First timers by status">{rows(6, 'data-skeleton-count')}</Part>
      <Part title="Needs attention">{rows(5, 'data-skeleton-count')}</Part>
      <Part title="Who follows up how many">{rows(3, 'data-skeleton-load')}</Part>
    </div>
  );
}

/**
 * The follow-up picture on the Home of admins and Follow-up leaders (phase
 * F, spec 12): open first timers by journey status, what needs attention
 * (two-week visits, first timers nobody has, first timers nobody has
 * contacted for a week, and those who stopped coming; phase P) and who
 * follows up how many, each count opening First timers with exactly those
 * first timers (phase O).
 */
export function FollowUpOverview() {
  const overview = useFollowUpOverview();
  const words = useStatusWords();

  let body;
  if (overview.isPending) body = <OverviewSkeleton />;
  else if (couldNotLoad(overview))
    body = <ErrorState error={overview.error} onRetry={() => overview.refetch()} />;
  else {
    const data = overview.data;
    const more = data.load_total - data.load.length;
    body = (
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        <Part title="First timers by status">
          <ul aria-label="First timers by status">
            {data.pipeline.map((row) => (
              <CountRow
                key={row.status}
                label={words.journey(row.status)}
                count={row.count}
                to={`${FIRST_TIMERS_PATH}?journey=${row.status}`}
              />
            ))}
          </ul>
        </Part>
        <Part title="Needs attention">
          <ul aria-label="Needs attention">
            <CountRow
              label="Two-week visits overdue"
              count={data.visits.overdue}
              to={`${FIRST_TIMERS_PATH}?visit=overdue`}
              warn
            />
            <CountRow label="Two-week visits due" count={data.visits.due} to={`${FIRST_TIMERS_PATH}?visit=due`} />
            <CountRow label="No one assigned yet" count={data.waiting} to={`${FIRST_TIMERS_PATH}?assigned_to=none`} warn />
            <CountRow label="Not contacted for a week" count={data.quiet} to={`${FIRST_TIMERS_PATH}?quiet=1`} warn />
            <CountRow label="Haven’t come in 2 weeks" count={data.away} to={`${FIRST_TIMERS_PATH}?away=1`} warn />
          </ul>
        </Part>
        <Part title="Who follows up how many">
          {data.load.length === 0 ? (
            <p className="text-ui text-ink-muted">No one is following anyone up yet.</p>
          ) : (
            <ul aria-label="Who follows up how many">
              {data.load.map((row) => (
                <CountRow
                  key={row.user_id}
                  label={row.name}
                  count={row.people}
                  to={`${FIRST_TIMERS_PATH}?assigned_to=${row.user_id}`}
                />
              ))}
            </ul>
          )}
          {more > 0 && (
            <p className="text-caption text-ink-muted">{`And ${plural(more, 'more follow-up person', 'more follow-up people')}.`}</p>
          )}
        </Part>
      </div>
    );
  }

  return (
    <Panel icon={Route} title="Follow-up" description="How your first timers are being followed up.">
      {body}
    </Panel>
  );
}
