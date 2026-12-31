import { Crown, UserRoundCheck, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router';
import { POSITION_LABELS } from '@/app/session';
import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { PageBanner, PageBannerSkeleton } from '@/components/ui/PageBanner/PageBanner';
import { Pagination } from '@/components/ui/Pagination/Pagination';
import { PersonCell } from '@/components/ui/PersonCell/PersonCell';
import { Skeleton, TableSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { Table } from '@/components/ui/Table/Table';
import { NotFoundState } from '@/components/ui/NotFoundState/NotFoundState';
import { isApiError } from '@/lib/api/errors';
import { couldNotLoad } from '@/lib/api/queries';
import { useUnit } from '../api/useUnit';
import { useUnitMembers } from '../api/useUnitMembers';
import { AddUnitMemberDialog } from '../components/AddUnitMemberDialog';
import { PositionMenu } from '../components/PositionMenu';
import { RemoveUnitMemberDialog } from '../components/RemoveUnitMemberDialog';

const memberColumns = (unit, onRemove) => [
  {
    key: 'person',
    header: 'Person',
    primary: true,
    cell: (member) => <PersonCell name={member.name} email={member.email} avatarUrl={member.avatar_url} />,
  },
  { key: 'place', header: 'Place', cell: (member) => POSITION_LABELS[member.position] ?? member.position },
  {
    key: 'actions',
    header: 'Actions',
    cell: (member) => <PositionMenu unit={unit} member={member} onRemove={() => onRemove(member)} />,
  },
];

/** What the unit is, under its name (design A): the church's two special units say so. */
const KIND_WORDS = Object.freeze({ follow_up: 'Follow-up unit', ushering: 'Ushering unit' });
const kindOf = (unit) => KIND_WORDS[unit.kind] ?? 'Unit';
// The kind isn't known until the unit arrives: a bar on the line it will take.
const KIND_PLACEHOLDER = (
  <Skeleton as="span" className="inline-block h-3 w-24 bg-on-feature/10 align-middle" />
);

const BACK = Object.freeze({ to: '/dashboard/units', label: 'Units' });
/** The page's column: the banner and each part under it, spaced as on a person's page (design A). */
const PAGE = 'flex flex-col gap-6';


/** The unit banner's three facts (design A), shared with its skeleton. */
const FACTS = Object.freeze([
  { key: 'leader', icon: Crown, term: 'Leaders' },
  { key: 'assistant', icon: UserRoundCheck, term: 'Assistant leaders' },
  { key: 'members', icon: UsersRound, term: 'Members' },
]);

const namesIn = (unit, position) => {
  const names = (unit.leaders ?? [])
    .filter((leader) => leader.position === position)
    .map((leader) => leader.name);
  return names.length > 0 ? (
    names.join(', ')
  ) : (
    <span className="font-normal text-on-feature-muted">None yet</span>
  );
};

const factsOf = (unit) =>
  FACTS.map((fact) => ({
    ...fact,
    value: fact.key === 'members' ? (unit.members_count ?? 0) : namesIn(unit, fact.key),
  }));

/** The top of the unit's page: its name, what it is, the viewer's own place, Add a member, who leads it. */
function UnitBanner({ unit, onAdd }) {
  return (
    <PageBanner
      title={unit.name}
      subtitle={kindOf(unit)}
      icon={UsersRound}
      labels={
        unit.my_position && (
          <Badge tone="brand" size="md">
            You: {POSITION_LABELS[unit.my_position]}
          </Badge>
        )
      }
      actions={
        unit.can.manage && (
          <Button variant="feature" onClick={onAdd}>
            Add a member
          </Button>
        )
      }
      facts={factsOf(unit)}
      back={BACK}
    />
  );
}

/** The unit's members, a page at a time. */
function Members({ unit, unitId, onRemove }) {
  const [page, setPage] = useState(1);
  const members = useUnitMembers(unitId, page);
  const columns = memberColumns(unit, onRemove);

  if (members.isPending) return <TableSkeleton columns={columns} rows={4} />;
  if (couldNotLoad(members)) return <ErrorState error={members.error} onRetry={() => members.refetch()} />;
  if (members.data.data.length === 0) {
    return (
      <EmptyState
        icon={UsersRound}
        title="No one is in this unit yet"
        description="Add the members who serve in it."
      />
    );
  }

  // The table and its pages are one part of the page's column.
  return (
    <div>
      <Table caption="Members" columns={columns} rows={members.data.data} rowKey={(member) => member.id} />
      <Pagination meta={members.data.meta} onPageChange={setPage} />
    </div>
  );
}

function UnitNotFound({ back }) {
  return (
    <NotFoundState
      icon={UsersRound}
      title="Unit not found"
      description="It may have been deleted, or it isn’t one you can see."
      action={{ to: back.to, label: `Back to ${back.label}` }}
    />
  );
}

/**
 * One unit (2E, ADR 0022): its members and their places. The admin adds
 * anyone and appoints leaders and assistant leaders; the unit's leaders add
 * and remove plain members. Someone leaving the Follow-up unit with open
 * people hands them over first.
 */
export function UnitPage() {
  const { id } = useParams();
  const unit = useUnit(id);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState(null);
  // A unit they may not open reads as not found, like one that isn't there (round 3A).
  if (isApiError(unit.error) && [403, 404].includes(unit.error.status)) return <UnitNotFound back={BACK} />;
  if (couldNotLoad(unit)) return <ErrorState error={unit.error} onRetry={() => unit.refetch()} />;

  const data = unit.data;

  return (
    <div className={PAGE}>
      {data ? (
        <UnitBanner unit={data} onAdd={() => setAdding(true)} />
      ) : (
        <PageBannerSkeleton
          title="Unit"
          subtitle={KIND_PLACEHOLDER}
          icon={UsersRound}
          facts={FACTS}
          back={BACK}
        />
      )}
      {data ? (
        <Members unit={data} unitId={id} onRemove={setRemoving} />
      ) : (
        // The members wait for the unit, so their actions know what the viewer may do.
        <TableSkeleton columns={memberColumns(null, () => {})} rows={4} />
      )}
      {adding && <AddUnitMemberDialog unit={data} onClose={() => setAdding(false)} />}
      {removing && (
        <RemoveUnitMemberDialog
          key={removing.id}
          unit={data}
          member={removing}
          onClose={() => setRemoving(null)}
        />
      )}
    </div>
  );
}
