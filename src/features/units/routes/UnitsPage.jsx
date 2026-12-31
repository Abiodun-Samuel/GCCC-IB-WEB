import { UsersRound } from 'lucide-react';
import { useState } from 'react';
import { POSITION_LABELS, runsChurch, useSession } from '@/app/session';
import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { TableSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { Table } from '@/components/ui/Table/Table';
import { useToast } from '@/components/ui/Toast/Toast';
import { couldNotLoad } from '@/lib/api/queries';
import { formatCount } from '@/lib/format/format';
import { useCreateUnit, useUnits } from '../api/useUnits';
import { UnitNameDialog } from '../components/UnitNameDialog';
import { UnitRowActions } from '../components/UnitRowActions';

const columns = (unitPath, attendanceUnit) => [
  {
    key: 'name',
    header: 'Unit',
    primary: true,
    cell: (unit) => (
      <span className="flex flex-wrap items-center gap-2">
        <Link to={unitPath(unit.id)} className="wrap-break-word">
          {unit.name}
        </Link>
        {unit.kind === 'follow_up' && <Badge tone="brand" size="xs">Works with people</Badge>}
        {unit.kind === 'ushering' && <Badge size="xs">Records attendance</Badge>}
      </span>
    ),
  },
  {
    key: 'leaders',
    header: 'Leaders',
    cell: (unit) =>
      unit.leaders.length > 0 ? (
        <ul className="flex flex-col gap-0.5">
          {unit.leaders.map((leader) => (
            <li key={leader.id} className="wrap-break-word">
              {leader.name} <span className="text-ink-muted">({POSITION_LABELS[leader.position] ?? leader.position})</span>
            </li>
          ))}
        </ul>
      ) : (
        <span className="text-ink-muted">No leader yet</span>
      ),
  },
  { key: 'members', header: 'Members', cell: (unit) => formatCount(unit.members_count ?? 0) },
  { key: 'actions', header: 'Actions', cell: (unit) => <UnitRowActions unit={unit} attendanceUnit={attendanceUnit} /> },
];

/**
 * The church's units (2E, ADR 0022): the admin sees them all and adds,
 * renames and deletes them; a unit's leaders and assistant leaders see the
 * ones they lead. Each opens its own page, where its members are kept, and
 * each row's ⋯ menu holds what the viewer may do with it (phase Q item 7).
 */
export function UnitsPage() {
  const { me } = useSession();
  const isAdmin = runsChurch(me);
  const toast = useToast();
  const units = useUnits();
  const create = useCreateUnit();
  const [adding, setAdding] = useState(false);
  const attendanceUnit = units.data?.find((unit) => unit.kind === 'ushering')?.name ?? null;
  const unitColumns = columns((id) => `/dashboard/units/${id}`, attendanceUnit);

  let body;
  if (units.isPending) body = <TableSkeleton columns={unitColumns} rows={4} />;
  else if (couldNotLoad(units)) body = <ErrorState error={units.error} onRetry={() => units.refetch()} />;
  else if (units.data.length === 0)
    body = (
      <EmptyState
        icon={UsersRound}
        title="No units yet"
        description={isAdmin ? 'Add the units your Glory Team serve in.' : 'Units you lead show here.'}
      />
    );
  else body = <Table caption="Units" columns={unitColumns} rows={units.data} rowKey={(unit) => unit.id} />;

  return (
    <>
      <PageHeader
        title="Units"
        icon={UsersRound}
        description={
          isAdmin
            ? 'The units your Glory Team serve in. Choose each one’s leaders; they add its members.'
            : 'The units you lead. Open one to add or remove its members.'
        }
        actions={isAdmin && <Button onClick={() => setAdding(true)}>New unit</Button>}
      />
      {body}
      {adding && (
        <UnitNameDialog
          title="New unit"
          saveLabel="Add unit"
          pending={create.isPending}
          onSave={(name) => create.mutateAsync(name).then(() => toast.success('Unit added'))}
          onClose={() => setAdding(false)}
        />
      )}
    </>
  );
}
