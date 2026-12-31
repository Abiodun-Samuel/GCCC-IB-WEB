import { ScrollText } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { useSession } from '@/app/session';
import { DatePicker } from '@/components/ui/DatePicker/DatePicker';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { Pagination } from '@/components/ui/Pagination/Pagination';
import { Select } from '@/components/ui/Select/Select';
import { TableSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { Table } from '@/components/ui/Table/Table';
import { couldNotLoad } from '@/lib/api/queries';
import { formatDateTime, todayIn } from '@/lib/format/format';
import { useActivityLog } from '../api/useActivityLog';
import { KIND_FILTER, KINDS, kindLabel } from '../utils/kinds';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The filters and page, kept in the address so the back button keeps them; anything else there is ignored. */
function useLogParams() {
  const [params, setParams] = useSearchParams();
  const day = (key) => (DAY.test(params.get(key) ?? '') ? params.get(key) : null);
  const page = Number(params.get('page'));

  /** Sets one value; any change but the page starts again from page 1. */
  const set = (key) => (value) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value === null || value === 'all') next.delete(key);
        else next.set(key, String(value));
        if (key !== 'page') next.delete('page');
        return next;
      },
      { replace: true },
    );

  return {
    kind: KINDS.some(({ value }) => value === params.get('kind')) ? params.get('kind') : 'all',
    from: day('from'),
    to: day('to'),
    page: Number.isInteger(page) && page > 0 ? page : 1,
    set,
  };
}

const columns = (timeZone) => [
  {
    key: 'who',
    header: 'Who',
    primary: true,
    cell: (row) => (
      <span className="flex flex-col gap-0.5">
        <span className="wrap-break-word">{row.who}</span>
        <span className="text-caption font-normal text-ink-muted">{kindLabel(row.group)}</span>
      </span>
    ),
  },
  { key: 'text', header: 'What they did', wrap: true, cell: (row) => row.text },
  { key: 'when', header: 'When', cell: (row) => formatDateTime(row.created_at, timeZone) },
  { key: 'ip', header: 'IP address', cell: (row) => row.ip ?? <span className="text-ink-muted">None kept</span> },
];

/** The list in whichever state it's in. */
function Log({ log, timeZone, onPageChange }) {
  if (log.isPending) return <TableSkeleton columns={columns(timeZone)} rows={10} caption="Loading the activity log" />;
  if (couldNotLoad(log)) return <ErrorState error={log.error} onRetry={() => log.refetch()} />;

  const { data: rows, meta } = log.data;
  if (rows.length === 0) {
    return <EmptyState icon={ScrollText} title="Nothing recorded" description="Try another kind or other days." />;
  }
  return (
    <>
      <Table caption="Activity log" columns={columns(timeZone)} rows={rows} rowKey={(row) => row.id} />
      <Pagination meta={meta} onPageChange={onPageChange} />
    </>
  );
}

/**
 * The activity log for super admins (phase P): who signed in, what was
 * changed, downloaded or deleted, and when, newest first, by kind and by the
 * church's days. Read only. The log keeps no names, so a name is today's and
 * someone deleted since is "A deleted account".
 */
export function ActivityLogPage() {
  const { me } = useSession();
  const { kind, from, to, page, set } = useLogParams();
  const timeZone = me.church.timezone;
  const today = todayIn(timeZone);
  const log = useActivityLog({ group: kind === 'all' ? undefined : kind, from: from ?? undefined, to: to ?? undefined, page });

  return (
    <>
      <PageHeader
        title="Activity log"
        icon={ScrollText}
        description="Who signed in, what was changed, downloaded or deleted, and when. Only super admins see it."
      />
      <div role="search" aria-label="Narrow the log" className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Select label="Kind" options={KIND_FILTER} value={kind} onChange={set('kind')} className="sm:col-span-2 lg:col-span-1" />
        <DatePicker label="From" value={from} onChange={set('from')} maxValue={to ?? today} optional />
        <DatePicker label="To" value={to} onChange={set('to')} minValue={from ?? undefined} maxValue={today} optional />
      </div>
      <Log log={log} timeZone={timeZone} onPageChange={set('page')} />
    </>
  );
}
