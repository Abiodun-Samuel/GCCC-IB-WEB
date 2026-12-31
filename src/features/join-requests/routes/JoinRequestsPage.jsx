import { Hourglass, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { Pagination } from '@/components/ui/Pagination/Pagination';
import { Panel } from '@/components/ui/Panel/Panel';
import { TableSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { Table } from '@/components/ui/Table/Table';
import { formatPhone } from '@/lib/format/phone';
import { useJoinRequests } from '../api/useJoinRequests';
import { ApproveDialog } from '../components/ApproveDialog';
import { DeclineDialog } from '../components/DeclineDialog';
import { JoinLinkCard } from '../components/JoinLinkCard';
import { couldNotLoad } from '@/lib/api/queries';
import { GENDERS, useSession } from '@/app/session';
import { PersonCell } from '@/components/ui/PersonCell/PersonCell';
import { RelativeTime } from '@/components/ui/RelativeTime/RelativeTime';

const GENDER_LABELS = Object.fromEntries(GENDERS.map(({ value, label }) => [value, label]));

const columns = (church, onApprove, onDecline) => [
  {
    key: 'person',
    header: 'Person',
    primary: true,
    cell: (person) => <PersonCell name={person.name} email={person.email} />,
  },
  {
    key: 'phone',
    header: 'Phone',
    cell: (person) => formatPhone(person.phone, church.country_code) || 'None',
  },
  { key: 'gender', header: 'Gender', cell: (person) => GENDER_LABELS[person.gender] ?? person.gender },
  {
    key: 'asked',
    header: 'Asked',
    cell: (person) => <RelativeTime iso={person.created_at} timeZone={church.timezone} />,
  },
  {
    key: 'actions',
    header: 'Actions',
    cell: (person) => (
      <span className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => onApprove(person)}>
          Approve
        </Button>
        <Button size="sm" variant="ghost" onClick={() => onDecline(person)}>
          Decline
        </Button>
      </span>
    ),
  },
];

function WaitingList({ church }) {
  const [page, setPage] = useState(1);
  const waiting = useJoinRequests(page);
  const [approving, setApproving] = useState(null);
  const [declining, setDeclining] = useState(null);

  let body;
  if (waiting.isPending)
    body = (
      <TableSkeleton
        columns={columns(
          church,
          () => {},
          () => {},
        )}
        rows={3}
      />
    );
  else if (couldNotLoad(waiting))
    body = <ErrorState error={waiting.error} onRetry={() => waiting.refetch()} />;
  else if (waiting.data.data.length === 0)
    body = (
      <EmptyState
        title="No one is waiting for approval."
        description="When someone uses your join link, they’ll appear here."
      />
    );
  else
    body = (
      <>
        <Table
          caption="Waiting for approval"
          columns={columns(church, setApproving, setDeclining)}
          rows={waiting.data.data}
          rowKey={(person) => person.id}
        />
        <Pagination meta={waiting.data.meta} onPageChange={setPage} />
      </>
    );

  return (
    <Panel icon={Hourglass} title="Waiting for approval">
      {body}
      {approving && (
        <ApproveDialog key={approving.id} person={approving} onClose={() => setApproving(null)} />
      )}
      {declining && (
        <DeclineDialog key={declining.id} person={declining} onClose={() => setDeclining(null)} />
      )}
    </Panel>
  );
}

/** People who asked to join with the link, and the link itself (the admin's, ADR 0022). */
export function JoinRequestsPage() {
  const { me } = useSession();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Join requests"
        icon={UserPlus}
        description="People who asked to join with your link. Approve or turn down each one."
      />
      <JoinLinkCard />
      <WaitingList church={me.church} />
    </div>
  );
}
