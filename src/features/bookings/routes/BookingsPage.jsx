import { CalendarCheck, CalendarClock, CalendarRange } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useSession } from '@/app/session';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { Pagination } from '@/components/ui/Pagination/Pagination';
import { TableSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { Table } from '@/components/ui/Table/Table';
import { Tabs } from '@/components/ui/Tabs/Tabs';
import { ACTIVITY_KIND_LABELS, namesOf, personPath } from '@/features/people';
import { couldNotLoad } from '@/lib/api/queries';
import { formatShortDateTime } from '@/lib/format/format';
import { useChurchBookings } from '../api/useChurchBookings';

const TABS = [
  { id: 'overdue', label: 'Overdue' },
  { id: 'today', label: 'Today' },
  { id: 'upcoming', label: 'Coming up' },
];
const CAPTIONS = { overdue: 'Overdue calls and visits', today: 'Today’s calls and visits', upcoming: 'Calls and visits coming up' };
const EMPTY = {
  overdue: {
    icon: CalendarCheck,
    title: 'Nothing overdue',
    description: 'Every booked call and visit is on time.',
  },
  today: {
    icon: CalendarClock,
    title: 'Nothing booked for today',
    description: 'Calls and visits due today show here.',
  },
  upcoming: {
    icon: CalendarRange,
    title: 'Nothing coming up',
    description: 'Calls and visits booked from tomorrow on show here.',
  },
};

/** The bookings table's columns: the person (a link), kind, when (the church's time) and who. */
const columns = (timeZone) => [
  {
    key: 'person',
    header: 'Person',
    primary: true,
    cell: (booking) => (
      <Link to={personPath(booking.person)} className="font-semibold wrap-break-word">
        {booking.person.name}
      </Link>
    ),
  },
  { key: 'kind', header: 'Kind', cell: (booking) => ACTIVITY_KIND_LABELS[booking.kind] },
  { key: 'when', header: 'When', cell: (booking) => formatShortDateTime(booking.due_at, timeZone) },
  {
    key: 'who',
    header: 'Who',
    cell: (booking) =>
      booking.users.length > 0 ? namesOf(booking.users) : <span className="text-ink-muted">Nobody</span>,
  },
];

/** One tab's bookings, a page at a time. */
function BookingList({ when, timeZone }) {
  const [page, setPage] = useState(1);
  const bookings = useChurchBookings({ when, page });
  const tableColumns = columns(timeZone);

  if (bookings.isPending) return <TableSkeleton columns={tableColumns} rows={5} caption={CAPTIONS[when]} />;
  if (couldNotLoad(bookings)) return <ErrorState error={bookings.error} onRetry={() => bookings.refetch()} />;
  if (bookings.data.data.length === 0) return <EmptyState {...EMPTY[when]} />;

  return (
    <>
      <Table
        caption={CAPTIONS[when]}
        columns={tableColumns}
        rows={bookings.data.data}
        rowKey={(booking) => booking.id}
      />
      <Pagination meta={bookings.data.meta} onPageChange={setPage} />
    </>
  );
}

/**
 * Calls and visits (round 3A): the church's booked calls and visits, overdue,
 * today's and coming up, with who does each. For the admin and the Follow-up
 * unit's leaders, from the "Overdue calls and visits" count on Home.
 */
export function BookingsPage() {
  const { me } = useSession();
  const timeZone = me.church.timezone;
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((item) => item.id === params.get('tab')) ? params.get('tab') : 'overdue';

  return (
    <>
      <PageHeader
        title="Calls and visits"
        icon={CalendarClock}
        description="The calls and visits your team has booked, and who does each."
      />
      <Tabs
        label="Which calls and visits"
        selectedKey={tab}
        onSelectionChange={(key) => setParams(key === 'overdue' ? {} : { tab: key }, { replace: true })}
        items={TABS.map((item) => ({ ...item, content: <BookingList when={item.id} timeZone={timeZone} /> }))}
      />
    </>
  );
}
