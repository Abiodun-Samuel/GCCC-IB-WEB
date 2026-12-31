import { CalendarClock, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { useSession } from '@/app/session';
import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { TableSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { Table } from '@/components/ui/Table/Table';
import { couldNotLoad } from '@/lib/api/queries';
import { useServices } from '../api/useServices';
import { ServiceDialog } from '../components/ServiceDialog';
import { ServiceRowActions } from '../components/ServiceRowActions';
import { modeLabel, serviceWhen } from '../utils/services';

const LINK =
  'inline-flex items-center gap-1 font-medium text-accent underline underline-offset-4 transition-colors hover:text-ink';

/** Onsite, or online with its meeting link (opening in a new tab). */
function Where({ service }) {
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span>{modeLabel(service.mode)}</span>
      {service.mode === 'online' && service.meeting_url && (
        <a href={service.meeting_url} target="_blank" rel="noopener noreferrer" className={LINK}>
          Meeting link
          <span className="sr-only">for {service.name} (opens in a new tab)</span>
          <ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
      )}
    </span>
  );
}

const columns = (timeZone) => [
  {
    key: 'name',
    header: 'Service',
    primary: true,
    cell: (service) => (
      <span className="flex items-center gap-2">
        <span className="font-semibold">{service.name}</span>
        {service.archived && <Badge size="xs">Archived</Badge>}
      </span>
    ),
  },
  { key: 'when', header: 'When', cell: (service) => serviceWhen(service) },
  { key: 'where', header: 'Where', cell: (service) => <Where service={service} /> },
  {
    key: 'actions',
    header: 'Actions',
    cell: (service) => <ServiceRowActions service={service} timeZone={timeZone} />,
  },
];

/**
 * The church's services (phase D, phase O), kept by admins: weekly or once,
 * onsite or online with a meeting link, in the church's time. Attendance and
 * visits are recorded against them.
 */
export function ServicesPage() {
  const { me } = useSession();
  const timeZone = me.church.timezone;
  const services = useServices();
  const [adding, setAdding] = useState(false);
  const serviceColumns = columns(timeZone);

  let body;
  if (services.isPending) body = <TableSkeleton columns={serviceColumns} rows={3} />;
  else if (couldNotLoad(services))
    body = <ErrorState error={services.error} onRetry={() => services.refetch()} />;
  else if (services.data.length === 0)
    body = (
      <EmptyState
        icon={CalendarClock}
        title="No services yet"
        description="Add the church’s services, so attendance and visits can be recorded for them."
      />
    );
  else
    body = (
      <Table
        caption="Services"
        columns={serviceColumns}
        rows={services.data}
        rowKey={(service) => service.id}
      />
    );

  return (
    <>
      <PageHeader
        title="Services"
        icon={CalendarClock}
        description="The church’s services and their times, in the church’s time zone. Attendance and visits are recorded against them."
        actions={<Button onClick={() => setAdding(true)}>Add a service</Button>}
      />
      {body}
      {adding && <ServiceDialog timeZone={timeZone} onClose={() => setAdding(false)} />}
    </>
  );
}
