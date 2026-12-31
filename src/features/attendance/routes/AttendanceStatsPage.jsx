import {
  CalendarCheck,
  ChartColumn,
  ChartLine,
  ChartNoAxesColumn,
  MonitorPlay,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { useId, useState } from 'react';
import { recordsAttendance, useSession } from '@/app/session';
import { Badge } from '@/components/ui/Badge/Badge';
import { ChartFigure, ChartFigureSkeleton } from '@/components/ui/ChartFigure/ChartFigure';
import { CONTROL_SQUARE } from '@/components/ui/controlSize';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { Select } from '@/components/ui/Select/Select';
import { Skeleton, TableSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { Spinner } from '@/components/ui/Spinner/Spinner';
import { StatBand, StatBandSkeleton } from '@/components/ui/StatBand/StatBand';
import { StatTile } from '@/components/ui/StatTile/StatTile';
import { Table } from '@/components/ui/Table/Table';
import { useServices } from '@/features/services';
import { couldNotLoad } from '@/lib/api/queries';
import { formatChurchDate, formatChurchDay, formatCount, formatDay } from '@/lib/format/format';
import { useAttendanceStats } from '../api/useAttendance';
import { AttendanceBar } from '../components/AttendanceBar';
import { changeShort, changeWords, monthChart, monthLabel, people, trendChart } from '../utils/attendance';

/** The periods on offer, in weeks, and the default (the API's). */
const PERIODS = [4, 12, 26, 52];
const DEFAULT_WEEKS = 12;
const PERIOD_OPTIONS = PERIODS.map((weeks) => ({ value: String(weeks), label: `Last ${weeks} weeks` }));
const ALL = 'all';
const NOT_RECORDED = 'Not recorded';

const FIGURES = Object.freeze({
  trend: { title: 'Attendance by service', kind: 'line', labelHeading: 'Service day', icon: ChartLine },
  months: { title: 'Average per service, each month', kind: 'bar', labelHeading: 'Month', icon: ChartColumn },
});
const CARD = 'flex min-w-0 flex-col gap-4 rounded-control border border-line bg-surface p-4 sm:p-5';
const CARD_HEADING = 'text-section font-semibold text-ink';

const SERVICE_COLUMNS = [
  {
    key: 'service',
    header: 'Service',
    primary: true,
    cell: (row) => (
      <span className="flex items-center gap-2">
        {row.service}
        {row.mode === 'online' && <Badge size="xs">Online</Badge>}
      </span>
    ),
  },
  { key: 'times', header: 'Times recorded', cell: (row) => formatCount(row.times) },
  { key: 'average', header: 'Average', cell: (row) => people(row.average) ?? '–' },
  { key: 'online', header: 'Online average', cell: (row) => people(row.online_average) ?? NOT_RECORDED },
  { key: 'highest', header: 'Highest', cell: (row) => formatCount(row.highest) },
  { key: 'lowest', header: 'Lowest', cell: (row) => formatCount(row.lowest) },
  {
    key: 'latest',
    header: 'Latest',
    cell: (row) => `${formatCount(row.latest.total)} on ${formatChurchDate(row.latest.held_on)}`,
  },
  { key: 'change', header: 'Change', cell: (row) => changeShort(row.change) ?? 'Nothing to compare' },
];

const MONTH_COLUMNS = [
  { key: 'month', header: 'Month', primary: true, cell: (row) => monthLabel(row.month) },
  { key: 'services', header: 'Services', cell: (row) => formatCount(row.services) },
  { key: 'men', header: 'Men', cell: (row) => formatCount(row.men) },
  { key: 'women', header: 'Women', cell: (row) => formatCount(row.women) },
  { key: 'children', header: 'Children', cell: (row) => formatCount(row.children) },
  {
    key: 'online',
    header: 'Online',
    cell: (row) => (row.online === null ? NOT_RECORDED : formatCount(row.online)),
  },
  { key: 'total', header: 'Everyone', cell: (row) => formatCount(row.total) },
  { key: 'average', header: 'Average', cell: (row) => people(row.average) ?? '–' },
];

/** The weeks' four headline numbers. */
function Glance({ data }) {
  const { summary } = data;
  return (
    <StatBand label="Attendance at a glance" caption={`${formatDay(data.from)} to ${formatDay(data.to)}`}>
      <StatTile
        icon={TrendingUp}
        label="Average attendance"
        value={people(summary.average) ?? '–'}
        hint="Everyone, per service"
        foot={changeWords(summary.change, data.weeks)}
      />
      <StatTile
        icon={CalendarCheck}
        label="Services recorded"
        value={summary.services}
        hint="In these weeks"
      />
      <StatTile
        icon={Trophy}
        tone="success"
        label="Highest"
        value={summary.highest?.total ?? '–'}
        hint={
          summary.highest
            ? `${summary.highest.service}, ${formatChurchDay(summary.highest.held_on)}`
            : 'Nothing recorded'
        }
        foot={
          summary.lowest &&
          `Lowest: ${formatCount(summary.lowest.total)}, ${summary.lowest.service}, ${formatChurchDay(summary.lowest.held_on)}`
        }
      />
      <StatTile
        icon={MonitorPlay}
        label="Joined online"
        value={summary.online ?? NOT_RECORDED}
        hint="In all, where it was recorded"
      />
    </StatBand>
  );
}

/** Men, women and children over the weeks, with each one's share. */
function WhoCame({ summary }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className={CARD}>
      <h2 id={headingId} className={CARD_HEADING}>
        Who came in person
      </h2>
      <p className="text-ui text-ink-muted">{formatCount(summary.in_person)} in person over these weeks.</p>
      <AttendanceBar numbers={summary} shares />
    </section>
  );
}

/** The page while its numbers load: the band, the two charts and the two tables in their places. */
function StatsSkeleton() {
  return (
    <div data-stats-skeleton="" aria-hidden="true" className="flex flex-col gap-8">
      <StatBandSkeleton count={4} />
      <div className={CARD}>
        <Skeleton className="h-6 w-44" />
        <Skeleton className="h-4 w-56" />
        <Skeleton className="h-2.5 w-full rounded-full" />
        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-4 w-24" />
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartFigureSkeleton title={FIGURES.trend.title} icon={FIGURES.trend.icon} />
        <ChartFigureSkeleton title={FIGURES.months.title} icon={FIGURES.months.icon} />
      </div>
      <TableSkeleton columns={SERVICE_COLUMNS} rows={3} caption="Each service" captionVisible />
      <TableSkeleton columns={MONTH_COLUMNS} rows={3} caption="Each month" captionVisible />
    </div>
  );
}

/** The numbers, the charts and the tables. */
function Stats({ data }) {
  if (data.summary.services === 0) {
    return (
      <EmptyState
        icon={ChartNoAxesColumn}
        title="No attendance recorded in these weeks"
        description="The statistics fill in as attendance is recorded after each service."
      />
    );
  }
  return (
    <div className="flex flex-col gap-8">
      <Glance data={data} />
      {data.summary.in_person > 0 && <WhoCame summary={data.summary} />}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartFigure
          {...FIGURES.trend}
          {...trendChart(data.trend)}
          empty="No attendance recorded in these weeks."
        />
        <ChartFigure
          {...FIGURES.months}
          {...monthChart(data.by_month)}
          empty="No attendance recorded in these weeks."
        />
      </div>
      <Table
        caption="Each service"
        captionVisible
        columns={SERVICE_COLUMNS}
        rows={data.by_service}
        rowKey={(row) => row.service_id}
      />
      <Table
        caption="Each month"
        captionVisible
        columns={MONTH_COLUMNS}
        rows={data.by_month}
        rowKey={(row) => row.month}
      />
    </div>
  );
}

/**
 * Attendance statistics (phase O; owner: "create an analytics, detailed
 * stats for the attendance too"), for those who record attendance and those
 * who see all people: over the last 4, 12, 26 or 52 weeks, for every service
 * or one, the average and its change, the highest and lowest, who came in
 * person, online, each service over the weeks, each service's figures and
 * each month's. An online number never recorded is never read as 0.
 */
export function AttendanceStatsPage() {
  const { me } = useSession();
  const [weeks, setWeeks] = useState(DEFAULT_WEEKS);
  const [service, setService] = useState(ALL);
  const stats = useAttendanceStats({ weeks, service: service === ALL ? null : service });
  const services = useServices();
  const serviceOptions = [
    { value: ALL, label: 'All services' },
    ...(services.data ?? []).map((each) => ({
      value: each.id,
      label: each.archived ? `${each.name} (archived)` : each.name,
    })),
  ];

  let body;
  if (stats.isPending) body = <StatsSkeleton />;
  else if (couldNotLoad(stats)) body = <ErrorState error={stats.error} onRetry={() => stats.refetch()} />;
  else
    body = (
      // The last numbers stay while the next ones load.
      <div aria-busy={stats.isPlaceholderData}>
        <Stats data={stats.data} />
      </div>
    );

  return (
    <>
      <PageHeader
        title="Attendance statistics"
        icon={ChartNoAxesColumn}
        description="How attendance has gone, service by service, over the weeks you choose."
        back={recordsAttendance(me) ? { to: '/dashboard/attendance', label: 'Attendance' } : undefined}
        actions={
          <div className="flex flex-wrap items-end gap-3">
            <Select
              label="Period"
              options={PERIOD_OPTIONS}
              value={String(weeks)}
              onChange={(value) => setWeeks(Number(value))}
              className="w-44"
            />
            <Select
              label="Service"
              options={serviceOptions}
              value={service}
              onChange={setService}
              isDisabled={services.isPending}
              className="w-56"
            />
            {/* Room kept for the spinner, so nothing moves when it shows; after the
                pickers, so on a phone they line up on the left. */}
            <span className={`flex items-center justify-center ${CONTROL_SQUARE}`}>
              {stats.isPlaceholderData && <Spinner label="Loading the statistics" />}
            </span>
          </div>
        }
      />
      {body}
    </>
  );
}
