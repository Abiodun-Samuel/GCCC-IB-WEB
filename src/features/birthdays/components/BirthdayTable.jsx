import { Cake } from 'lucide-react';
import { useState } from 'react';
import { useLocation } from 'react-router';
import { useSession } from '@/app/session';
import { Badge } from '@/components/ui/Badge/Badge';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { Pagination } from '@/components/ui/Pagination/Pagination';
import { TableSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { Table } from '@/components/ui/Table/Table';
import { personPath } from '@/features/people';
import { couldNotLoad } from '@/lib/api/queries';
import { formatChurchDate, formatChurchDay, todayIn } from '@/lib/format/format';
import { BirthdayRowActions } from './BirthdayRowActions';
import { EmailCell } from './EmailCell';
import { ViewEmailDialog } from './ViewEmailDialog';

const muted = (text) => <span className="text-ink-muted">{text}</span>;

/** The day (today marked; its year when the list runs past this one), the person, who follows them up, their email and its actions. */
const columns = ({ today, anyYear, from, greetingOn, onView }) =>
  [
    {
      key: 'day',
      header: 'Day',
      cell: (row) => (
        <span className="flex items-center gap-2">
          {row.date ? (anyYear ? formatChurchDate : formatChurchDay)(row.date) : muted('No birthday')}
          {row.date === today && (
            <Badge tone="brand" size="xs" icon={Cake}>
              Today
            </Badge>
          )}
        </span>
      ),
    },
    {
      key: 'person',
      header: 'Person',
      primary: true,
      cell: (row) => (
        <Link to={personPath(row.person)} className="font-semibold">
          {row.person.name}
        </Link>
      ),
    },
    !anyYear && { key: 'assigned_to', header: 'Followed up by', cell: (row) => row.assigned_to?.name ?? muted('Nobody') },
    { key: 'email', header: 'Birthday email', cell: (row) => <EmailCell row={row} onView={() => onView(row.person)} /> },
    {
      key: 'actions',
      header: 'Actions',
      cell: (row) => <BirthdayRowActions row={row} from={from} greetingOn={greetingOn} onView={() => onView(row.person)} />,
    },
  ].filter(Boolean);

/**
 * A page of birthdays, or of personal birthday emails, with the email each
 * gets, and the dialog that shows a personal one.
 * @param {{ list: import('@tanstack/react-query').UseQueryResult, caption: string, empty: React.ReactNode, anyYear?: boolean, onPageChange: (page: number) => void }} props
 *   `anyYear`: the days run over more than one year (the personal emails),
 *   so each says its year, and who follows them up is left out
 */
export function BirthdayTable({ list, caption, empty, anyYear = false, onPageChange }) {
  const { me } = useSession();
  const { pathname, search } = useLocation();
  const [viewing, setViewing] = useState(null);
  const from = `${pathname}${search}`;
  const tableColumns = columns({
    today: todayIn(me.church.timezone),
    anyYear,
    from,
    greetingOn: list.data?.meta.greeting_on ?? true,
    onView: setViewing,
  });

  if (list.isPending) return <TableSkeleton columns={tableColumns} rows={5} caption={caption} />;
  if (couldNotLoad(list)) return <ErrorState error={list.error} onRetry={() => list.refetch()} />;

  return (
    <>
      {list.data.data.length === 0 ? (
        empty
      ) : (
        <Table caption={caption} columns={tableColumns} rows={list.data.data} rowKey={(row) => row.person.id} />
      )}
      <Pagination meta={list.data.meta} onPageChange={onPageChange} />
      <ViewEmailDialog person={viewing} from={from} onClose={() => setViewing(null)} />
    </>
  );
}
