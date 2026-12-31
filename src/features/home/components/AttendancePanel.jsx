import { ClipboardCheck } from 'lucide-react';
import { recordsAttendance, useSession } from '@/app/session';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { Panel } from '@/components/ui/Panel/Panel';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { changeWords, people, useAttendanceStats } from '@/features/attendance';
import { couldNotLoad } from '@/lib/api/queries';
import { formatChurchDay, formatCount } from '@/lib/format/format';

/** The weeks the panel looks back over. */
const WEEKS = 4;
const ROW =
  'flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line pt-2.5 first:border-t-0 first:pt-0';

/** The panel's shape while it loads: two services, then the average. */
function AttendanceSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4">
      <div className="flex flex-col gap-2.5">
        {Array.from({ length: 2 }, (_, index) => (
          <div key={index} data-skeleton-attendance="" className={ROW}>
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3.5 w-20" />
            </div>
            <Skeleton className="h-5 w-12" />
          </div>
        ))}
      </div>
      <Skeleton data-skeleton-average="" className="h-4 w-full max-w-md" />
    </div>
  );
}

/**
 * The attendance on the Home of admins and Follow-up leaders (phase O, in
 * place of today's registers): each service's latest numbers over the last
 * 4 weeks, the average a service and how it moved, and the statistics a
 * click away. With none recorded, it says so, and those who record
 * attendance get the way to it.
 */
export function AttendancePanel() {
  const { me } = useSession();
  const stats = useAttendanceStats({ weeks: WEEKS, service: null });

  let body;
  if (stats.isPending) body = <AttendanceSkeleton />;
  else if (couldNotLoad(stats)) body = <ErrorState error={stats.error} onRetry={() => stats.refetch()} />;
  else if (stats.data.summary.services === 0 || stats.data.by_service.length === 0)
    body = (
      <div className="flex flex-col items-start gap-3">
        <p className="text-ui text-ink-muted">{`No attendance was recorded in the last ${WEEKS} weeks.`}</p>
        {recordsAttendance(me) && (
          <Link to="/dashboard/attendance" variant="button" buttonVariant="secondary" buttonSize="sm">
            Record attendance
          </Link>
        )}
      </div>
    );
  else {
    const { summary, by_service: services } = stats.data;
    body = (
      <div className="flex flex-col gap-4">
        <ul aria-label="Latest attendance" className="flex flex-col gap-2.5">
          {services.map((service) => (
            <li key={service.service_id} className={ROW}>
              <span className="flex min-w-40 flex-1 flex-col">
                <span className="text-ui font-semibold text-ink wrap-break-word">{service.service}</span>
                <span className="text-caption text-ink-muted">{formatChurchDay(service.latest.held_on)}</span>
              </span>
              <span className="text-title font-semibold text-ink tabular-nums">
                {formatCount(service.latest.total)}
              </span>
            </li>
          ))}
        </ul>
        {summary.average !== null && (
          <p className="text-caption text-ink-muted">
            {`${people(summary.average)} a service on average over the last ${WEEKS} weeks. ${changeWords(summary.change, WEEKS)}.`}
          </p>
        )}
      </div>
    );
  }

  return (
    <Panel
      icon={ClipboardCheck}
      title="Attendance"
      aside={
        <Link to="/dashboard/attendance/statistics" className="text-ui">
          See the statistics
        </Link>
      }
    >
      {body}
    </Panel>
  );
}
