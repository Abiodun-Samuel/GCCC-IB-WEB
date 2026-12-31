import { Lock, MonitorPlay } from 'lucide-react';
import { useId } from 'react';
import { Badge } from '@/components/ui/Badge/Badge';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { formatCount } from '@/lib/format/format';
import { isOnline } from '../utils/attendance';
import { AttendanceBar } from './AttendanceBar';
import { AttendanceRowActions } from './AttendanceRowActions';

const CARD = 'flex min-w-0 flex-col gap-4 rounded-control border border-line bg-surface p-4 sm:p-5';

/** A figure under the bar: in person, online. */
function Figure({ label, children }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="text-caption text-ink-muted">{label}</dt>
      <dd className="text-ui font-semibold tabular-nums">{children}</dd>
    </div>
  );
}

/**
 * One service's attendance on one day: everyone, who came in person (men,
 * women and children) and how many joined online, a note, and who recorded
 * and finalised it. An online service has only its online number.
 * @param {{ attendance: object }} props an Attendance (OpenAPI)
 */
export function AttendanceCard({ attendance }) {
  const titleId = useId();
  const online = isOnline(attendance);

  return (
    <article aria-labelledby={titleId} className={CARD}>
      <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
        <div className="flex min-w-48 flex-1 flex-col gap-1">
          <h3 id={titleId} className="flex flex-wrap items-center gap-2 text-ui font-semibold">
            {attendance.service.name}
            {online && (
              <Badge size="xs" icon={MonitorPlay}>
                Online
              </Badge>
            )}
          </h3>
          <p className="flex items-baseline gap-1.5">
            <span className="text-stat font-semibold tabular-nums">{formatCount(attendance.total)}</span>
            <span className="text-caption text-ink-muted">in all</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          {attendance.final ? (
            <Badge tone="success" icon={Lock}>
              Final
            </Badge>
          ) : (
            <Badge>Open</Badge>
          )}
          <AttendanceRowActions attendance={attendance} />
        </div>
      </div>
      {!online && <AttendanceBar numbers={attendance} />}
      <dl className="flex flex-wrap gap-x-6 gap-y-1 border-t border-line pt-3">
        {!online && <Figure label="In person">{formatCount(attendance.in_person)}</Figure>}
        <Figure label="Online">
          {attendance.online === null ? (
            <span className="font-normal text-ink-muted">Not recorded</span>
          ) : (
            formatCount(attendance.online)
          )}
        </Figure>
      </dl>
      {attendance.note && <p className="text-ui break-words">{attendance.note}</p>}
      <p className="text-caption text-ink-muted">
        {attendance.recorded_by && `Recorded by ${attendance.recorded_by.name}.`}
        {attendance.finalised_by && ` Finalised by ${attendance.finalised_by.name}.`}
      </p>
    </article>
  );
}

/** An attendance card while the list loads: the same header, bar, three groups, figures and footer line. */
export function AttendanceCardSkeleton() {
  return (
    <div data-attendance-card-skeleton="" className={CARD}>
      <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
        <div className="flex min-w-48 flex-1 flex-col gap-2">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="my-px h-7 w-24" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-6 w-14 rounded-full" />
          <Skeleton control="sm" className="w-8" />
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-2.5 w-full rounded-full" />
        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-4 w-20" />
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-1 border-t border-line pt-3">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-5 w-24" />
      </div>
      <Skeleton className="h-3.5 w-40" />
    </div>
  );
}
