import { ChartNoAxesColumn, ClipboardCheck } from 'lucide-react';
import { useId, useState } from 'react';
import { seesAttendanceStats, useSession } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { Pagination } from '@/components/ui/Pagination/Pagination';
import { Select } from '@/components/ui/Select/Select';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { couldNotLoad } from '@/lib/api/queries';
import { formatChurchDate } from '@/lib/format/format';
import { useAttendanceList, useAttendanceSetup } from '../api/useAttendance';
import { AttendanceCard, AttendanceCardSkeleton } from '../components/AttendanceCard';
import { AttendanceDialog } from '../components/AttendanceDialog';
import { AttendanceUnit } from '../components/AttendanceUnit';
import { byDay } from '../utils/attendance';

const ALL = 'all';
const DAY_GRID = 'grid gap-4 lg:grid-cols-2';
const DAY_HEADING = 'text-section font-semibold';

/** One day's attendance, under its date. */
function Day({ day, list }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 id={headingId} className={DAY_HEADING}>
        {formatChurchDate(day)}
      </h2>
      <div className={DAY_GRID}>
        {list.map((attendance) => (
          <AttendanceCard key={attendance.id} attendance={attendance} />
        ))}
      </div>
    </section>
  );
}

/** A day and its cards while the list loads. */
function ListSkeleton() {
  return (
    <div data-attendance-skeleton="" aria-hidden="true" className="flex flex-col gap-3">
      <Skeleton className="h-6 w-36" />
      <div className={DAY_GRID}>
        <AttendanceCardSkeleton />
        <AttendanceCardSkeleton />
      </div>
    </div>
  );
}

/** Attendance, newest day first, for one service or all. */
function List({ service }) {
  const [page, setPage] = useState(1);
  const [shownFor, setShownFor] = useState(service);
  // A new filter starts from its first page.
  if (shownFor !== service) {
    setShownFor(service);
    setPage(1);
  }
  const list = useAttendanceList({ service, page });

  if (list.isPending) return <ListSkeleton />;
  if (couldNotLoad(list)) return <ErrorState error={list.error} onRetry={() => list.refetch()} />;
  if (list.data.data.length === 0) {
    return (
      <EmptyState
        icon={ClipboardCheck}
        title={service ? 'No attendance for this service yet' : 'No attendance recorded yet'}
        description="After each service, record how many came: men, women and children, and how many joined online."
      />
    );
  }
  return (
    <div className="flex flex-col gap-8">
      {byDay(list.data.data).map(({ day, list: dayList }) => (
        <Day key={day} day={day} list={dayList} />
      ))}
      <Pagination meta={list.data.meta} onPageChange={setPage} />
    </div>
  );
}

/**
 * Attendance (phase O; the service counts, renamed and reworked): after each
 * service the unit that records attendance (the Ushering unit to begin with)
 * records how many came, its leaders finalise it, and the admins choose the
 * unit. The statistics are a page of their own.
 */
export function AttendancePage() {
  const { me } = useSession();
  const setup = useAttendanceSetup();
  const [service, setService] = useState(ALL);
  const [recording, setRecording] = useState(false);
  const services = setup.data?.services ?? [];

  return (
    <>
      <PageHeader
        title="Attendance"
        icon={ClipboardCheck}
        description="How many came to each service: men, women and children, and how many joined online."
        actions={
          <div className="flex flex-wrap gap-3">
            {seesAttendanceStats(me) && (
              <Link to="/dashboard/attendance/statistics" variant="button" buttonVariant="secondary">
                <ChartNoAxesColumn className="size-4" aria-hidden="true" />
                Statistics
              </Link>
            )}
            {setup.isPending ? (
              <Skeleton control="md" className="w-40" />
            ) : (
              setup.data?.can.create && <Button onClick={() => setRecording(true)}>Record attendance</Button>
            )}
          </div>
        }
      />
      <div className="flex flex-col gap-6">
        {setup.isPending && <Skeleton className="h-12 w-full" />}
        {setup.data && <AttendanceUnit unit={setup.data.unit} canChoose={setup.data.can.choose_unit} />}
        {services.length > 1 && (
          <Select
            label="Service"
            className="sm:max-w-xs"
            options={[
              { value: ALL, label: 'All services' },
              ...services.map((each) => ({ value: each.id, label: each.name })),
            ]}
            value={service}
            onChange={setService}
          />
        )}
        <List service={service === ALL ? null : service} />
      </div>
      {recording && <AttendanceDialog onClose={() => setRecording(false)} />}
    </>
  );
}
