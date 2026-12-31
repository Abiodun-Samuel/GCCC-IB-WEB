import { Download, Mail, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router';
import { useSession } from '@/app/session';
import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { Pagination } from '@/components/ui/Pagination/Pagination';
import { RowActions } from '@/components/ui/RowActions/RowActions';
import { SearchInput } from '@/components/ui/SearchInput/SearchInput';
import { TableSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { Table } from '@/components/ui/Table/Table';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { couldNotLoad } from '@/lib/api/queries';
import { formatDateTime, plural } from '@/lib/format/format';
import { formatPhone } from '@/lib/format/phone';
import { useEvent, useExportRegistrations, useRegistrations, useRemoveRegistration } from '../api/useEvents';

/** Each answer as "Question: answer", one a line. */
function Answers({ questions, answers }) {
  const given = questions.filter((question) => answers[question.key] !== undefined);
  if (given.length === 0) return <span className="text-ink-muted">–</span>;
  return (
    <dl className="flex flex-col gap-1">
      {given.map((question) => {
        const value = answers[question.key];
        return (
          <div key={question.key}>
            <dt className="text-caption text-ink-muted">{question.label}</dt>
            <dd className="wrap-break-word">{typeof value === 'boolean' ? (value ? 'Yes' : 'No') : value}</dd>
          </div>
        );
      })}
    </dl>
  );
}

const columns = (event, timeZone, countryCode, onRemove = () => {}) => [
  {
    key: 'name',
    header: 'Name',
    primary: true,
    cell: (row) => (
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-semibold wrap-break-word">{row.name}</span>
        {row.account && <Badge size="xs">Signed in</Badge>}
      </span>
    ),
  },
  {
    key: 'contact',
    header: 'Phone and email',
    cell: (row) => (
      <span className="flex flex-col">
        <span>{row.phone ? formatPhone(row.phone, countryCode) : '–'}</span>
        {row.email && <span className="text-caption text-ink-muted wrap-break-word">{row.email}</span>}
      </span>
    ),
  },
  { key: 'answers', header: 'Answers', cell: (row) => <Answers questions={event?.questions ?? []} answers={row.answers} /> },
  { key: 'registered', header: 'Registered', cell: (row) => formatDateTime(row.created_at, timeZone) },
  {
    key: 'actions',
    header: 'Actions',
    cell: (row) => (
      <RowActions label={`Actions for ${row.name}`} items={[{ id: 'remove', label: 'Remove', icon: Trash2, tone: 'danger', onAction: () => onRemove(row) }]} />
    ),
  },
];

/**
 * Who registered for an event (admins and super admins, item 9): search by
 * name or phone (kept out of the address), each one's answers, a
 * spreadsheet of them all, emailing them (phase P), and removing one.
 */
export function EventRegistrationsPage() {
  const { id } = useParams();
  const { me } = useSession();
  const toast = useToast();
  const timeZone = me.church.timezone;
  const countryCode = me.church.country_code;
  const event = useEvent(id);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const registrations = useRegistrations(id, { search, page });
  const remove = useRemoveRegistration(id);
  const exportAll = useExportRegistrations(id, event.data?.title ?? 'event');
  const [removing, setRemoving] = useState(null);
  const title = event.data ? `Registrations: ${event.data.title}` : 'Registrations';

  const list = () => {
    if (registrations.isPending || event.isPending) {
      return <TableSkeleton columns={columns(null, timeZone, countryCode)} caption="Loading registrations" />;
    }
    if (couldNotLoad(registrations) || couldNotLoad(event)) {
      return <ErrorState error={registrations.error ?? event.error} onRetry={() => (registrations.refetch(), event.refetch())} />;
    }
    if (registrations.data.data.length === 0) {
      return <EmptyState icon={Users} title={search ? 'Nobody by that name or phone' : 'Nobody has registered yet'} description="Registrations show here as they come in." />;
    }
    return (
      <>
        <Table
          caption="Registrations"
          columns={columns(event.data, timeZone, countryCode, setRemoving)}
          rows={registrations.data.data}
          rowKey={(row) => row.id}
        />
        <Pagination meta={registrations.data.meta} onPageChange={setPage} />
      </>
    );
  };

  return (
    <>
      <PageHeader
        title={title}
        icon={Users}
        back={{ to: `/dashboard/events/${id}`, label: 'Event' }}
        description={registrations.data ? plural(registrations.data.meta.total, 'registration', 'registrations') : undefined}
        actions={
          <>
            <Button
              variant="secondary"
              loading={exportAll.isPending}
              onClick={() => exportAll.mutate(undefined, { onError: (error) => toast.error(errorMessage(error)) })}
            >
              <Download className="size-4" aria-hidden="true" />
              Download spreadsheet
            </Button>
            <Link to={`/dashboard/events/${id}/email`} variant="button">
              <Mail className="size-4" aria-hidden="true" />
              Email everyone
            </Link>
          </>
        }
      />
      <div role="search" aria-label="Find registrations" className="mb-5 max-w-xl">
        <SearchInput
          label="Search registrations"
          placeholder="Name or phone number"
          onSearch={(term) => {
            setSearch(term);
            setPage(1);
          }}
        />
      </div>
      {list()}
      <ConfirmDialog
        title={removing ? `Remove ${removing.name}?` : 'Remove?'}
        message="They’re taken off this event’s registrations. They can register again while registration is open."
        confirmLabel="Remove"
        tone="danger"
        isOpen={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        onConfirm={async () => {
          try {
            await remove.mutateAsync(removing.id);
          } catch (error) {
            toast.error(errorMessage(error));
            throw error;
          }
          toast.success(`${removing.name} removed.`);
          setRemoving(null);
        }}
      />
    </>
  );
}
