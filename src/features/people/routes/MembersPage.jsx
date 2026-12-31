import { SearchX, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { useLocation } from 'react-router';
import { runsChurch, seesAccounts, seesAllPeople, useSession } from '@/app/session';
import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { Pagination } from '@/components/ui/Pagination/Pagination';
import { PersonCell } from '@/components/ui/PersonCell/PersonCell';
import { SearchInput } from '@/components/ui/SearchInput/SearchInput';
import { Select } from '@/components/ui/Select/Select';
import { SelectionBarSkeleton } from '@/components/ui/SelectionBar/SelectionBar';
import { TableSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { Switch } from '@/components/ui/Switch/Switch';
import { Table } from '@/components/ui/Table/Table';
import { AccountStatusBadge, InviteAccountDialog } from '@/features/accounts';
import { AddToUnitDialog, UnitFilter } from '@/features/units';
import { ALL, useListParams, withAll } from '@/hooks/useListParams';
import { useNewParam } from '@/hooks/useNewParam';
import { couldNotLoad } from '@/lib/api/queries';
import { formatBirthday } from '@/lib/format/format';
import { formatPhone } from '@/lib/format/phone';
import { useMembers } from '../api/usePeople';
import { AssignedToFilter } from '../components/AssignedToFilter';
import { MemberBadge } from '../components/MemberBadge';
import { MemberRowActions } from '../components/MemberRowActions';
import { PeopleSelection } from '../components/PeopleSelection';
import { StatusBadge } from '../components/StatusBadge';
import { STATUSES, STOPPED } from '../utils/labels';
import { MEMBERS_PATH, personPath } from '../utils/paths';
import { mayEmail, toSelected } from '../utils/recipients';

const SORTS = [
  { value: 'name', label: 'Name A–Z' },
  { value: '-name', label: 'Name Z–A' },
  { value: '-member_since', label: 'Newest members first' },
  { value: 'member_since', label: 'Longest members first' },
  { value: '-created_at', label: 'Added most recently' },
];
const SORT_VALUES = new Set(SORTS.map((option) => option.value));
/** In a unit or an admin (phase B), or not: the API's `filter[glory_team]`. */
const GLORY_TEAM_FILTER = withAll('Everyone', [
  { value: 'yes', label: 'In the Glory Team' },
  { value: 'no', label: 'Not in the Glory Team' },
]);
const GLORY_TEAM_VALUES = new Set(GLORY_TEAM_FILTER.map((option) => option.value));
/** How they sign in, for those who see accounts: the API's `filter[account]`. */
const NO_SIGN_IN = 'Doesn’t sign in';
const ACCOUNT_FILTER = withAll('Anyone', [
  { value: 'active', label: 'Active' },
  { value: 'invited', label: 'Invited' },
  { value: 'deactivated', label: 'Deactivated' },
  { value: 'none', label: NO_SIGN_IN },
]);
const ACCOUNT_VALUES = new Set(ACCOUNT_FILTER.map((option) => option.value));
/**
 * Members for their first 8 weeks (phase C): the API's `filter[new]=1`, kept
 * in the address as `new_members=1`, since `new=1` is + New's invitation.
 */
const NEW = '1';

/** The list's filters, read from the URL. */
const readFilters = (read) => ({
  gloryTeam: GLORY_TEAM_VALUES.has(read('glory_team', ALL)) ? read('glory_team', ALL) : ALL,
  unit: read('unit', ALL),
  account: ACCOUNT_VALUES.has(read('account', ALL)) ? read('account', ALL) : ALL,
  assignedTo: read('assigned_to', ALL),
  isNew: read('new_members', ALL) === NEW ? NEW : ALL,
  status: read('status', 'open') === STOPPED ? STOPPED : 'open',
  sort: SORT_VALUES.has(read('sort', 'name')) ? read('sort', 'name') : 'name',
});

/** True when the list shows everything: no search and no filters. */
const isUnfiltered = (state) =>
  state.search === '' &&
  [state.gloryTeam, state.unit, state.account, state.assignedTo, state.isNew].every((value) => value === ALL);

const muted = (text) => <span className="text-ink-muted">{text}</span>;

/** "Choir (leader), Media": a unit's leaders and assistants say so. */
const unitsLine = (units) =>
  units.length === 0
    ? muted('Not in a unit')
    : units
        .map((unit) =>
          unit.position === 'leader' || unit.position === 'assistant'
            ? `${unit.name} (${unit.position === 'leader' ? 'leader' : 'assistant leader'})`
            : unit.name,
        )
        .join(', ');

/** The list's columns; `listPath` is where a member's page's back link returns to. */
const columns = ({ countryCode, listPath = MEMBERS_PATH, withSignIn }) => [
  {
    key: 'member',
    header: 'Name',
    primary: true,
    // Their face beside their name (phase R): the skeleton draws its circle.
    avatar: true,
    cell: (member) => (
      <span className="flex flex-col gap-1.5">
        <PersonCell
          name={member.name}
          to={personPath({ ...member, membership: 'member' })}
          state={{ from: listPath }}
          avatarUrl={member.face_url}
        />
        <span className="flex flex-wrap gap-1.5 pl-9">
          <MemberBadge gloryTeam={member.glory_team} newMember={member.new_member} size="xs" />
          {member.stop_status && <StatusBadge stopStatus={member.stop_status} size="xs" />}
        </span>
      </span>
    ),
  },
  {
    key: 'phone',
    header: 'Phone',
    cell: (member) => (member.phone ? formatPhone(member.phone, countryCode) : muted('Not given')),
  },
  { key: 'email', header: 'Email', cell: (member) => member.email || muted('Not given') },
  { key: 'units', header: 'Units', wrap: true, cell: (member) => unitsLine(member.units) },
  {
    key: 'birthday',
    header: 'Birthday',
    cell: (member) => (member.birthday ? formatBirthday(member.birthday) : muted('Not given')),
  },
  {
    key: 'assigned_to',
    header: 'Followed up by',
    cell: (member) => member.assigned_to?.name ?? muted('Nobody'),
  },
  ...(withSignIn
    ? [
        {
          key: 'account',
          header: 'Sign-in',
          cell: (member) =>
            member.account ? (
              <AccountStatusBadge status={member.account.status} />
            ) : (
              <Badge tone="neutral">{NO_SIGN_IN}</Badge>
            ),
        },
      ]
    : []),
  {
    key: 'actions',
    header: 'Actions',
    cell: (member) => <MemberRowActions member={member} listPath={listPath} />,
  },
];

function MemberList({ state, countryCode, withSignIn, isAdmin, onPageChange, selected, onSelectedChange, onAddToUnit }) {
  const location = useLocation();
  const listPath = `${location.pathname}${location.search}`;
  const members = useMembers({
    gloryTeam: state.gloryTeam === ALL ? undefined : state.gloryTeam,
    unit: state.unit === ALL ? undefined : state.unit,
    account: state.account === ALL ? undefined : state.account,
    assignedTo: state.assignedTo === ALL ? undefined : state.assignedTo,
    isNew: state.isNew === ALL ? undefined : state.isNew,
    status: state.status,
    search: state.search || undefined,
    sort: state.sort,
    page: state.page,
  });

  if (members.isPending) {
    return (
      <TableSkeleton
        columns={columns({ countryCode, withSignIn })}
        rows={6}
        selectable
        toolbar={<SelectionBarSkeleton />}
      />
    );
  }
  if (couldNotLoad(members)) return <ErrorState error={members.error} onRetry={() => members.refetch()} />;

  if (members.data.data.length === 0) {
    if (isUnfiltered(state) && state.status === 'open') {
      return (
        <EmptyState
          icon={UsersRound}
          title="No members yet"
          description="Members appear here when they’re added, uploaded or invited to sign in, and when a first timer becomes one."
          action={
            isAdmin && (
              <Link to={`${MEMBERS_PATH}/new`} variant="button">
                Add a member
              </Link>
            )
          }
        />
      );
    }
    return (
      <EmptyState
        icon={SearchX}
        title={state.status === STOPPED && isUnfiltered(state) ? 'No one’s follow-up has stopped' : 'No one matches'}
        description={
          state.status === STOPPED && isUnfiltered(state)
            ? 'Members whose follow-up is stopped, such as those who moved away, show here.'
            : 'Try other filters or another search.'
        }
      />
    );
  }

  const rows = members.data.data;
  // An admin may add any of them to a unit; anyone else ticks those they may email.
  const isSelectable = (member) => isAdmin || mayEmail(member);
  // Ticked members stay ticked across pages; a newly ticked row joins them.
  const select = (keys) => {
    const next = new Map([...selected].filter(([id]) => keys.has(id)));
    for (const row of rows) if (keys.has(row.id) && !next.has(row.id)) next.set(row.id, toSelected(row));
    onSelectedChange(next);
  };

  return (
    <>
      <Table
        toolbar={
          <PeopleSelection rows={rows} selected={selected} onChange={onSelectedChange} isSelectable={isSelectable}>
            {isAdmin && (
              <Button size="sm" variant="secondary" onClick={onAddToUnit}>
                <UsersRound className="size-4" aria-hidden="true" />
                Add to a unit
              </Button>
            )}
          </PeopleSelection>
        }
        caption="Members"
        columns={columns({ countryCode, listPath, withSignIn })}
        rows={rows}
        rowKey={(member) => member.id}
        selection={{
          selectedKeys: new Set(selected.keys()),
          onChange: select,
          rowLabel: (member) => `Select ${member.name}`,
          isSelectable,
        }}
      />
      <Pagination meta={members.data.meta} onPageChange={onPageChange} />
    </>
  );
}

/**
 * Members (phase O, replacing the Glory Team page): the members the viewer
 * may see, in the Glory Team or not, with how to reach them, their units,
 * birthday and who follows them up; how each signs in for those who see
 * accounts. Search by name, phone or email, filter, and tick members to
 * email them. Admins add, upload and invite members, and add them to a unit (ADR 0061); `?new=1` (+ New) opens
 * the invitation.
 */
export function MembersPage() {
  const { me } = useSession();
  const isAdmin = runsChurch(me);
  const withSignIn = seesAccounts(me);
  const { state, set, searchFor } = useListParams(readFilters);
  const [selected, setSelected] = useState(() => new Map());
  const [joining, setJoining] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [invitingFromLink, closeNewParam] = useNewParam(isAdmin);

  return (
    <>
      <PageHeader
        title="Members"
        icon={UsersRound}
        description={
          seesAllPeople(me)
            ? 'Everyone who belongs to the church, in the Glory Team or not.'
            : 'The members you follow up or added.'
        }
        actions={
          isAdmin && (
            <div className="flex flex-wrap gap-3">
              <Button variant="secondary" onClick={() => setInviting(true)}>
                Invite to sign in
              </Button>
              <Link to={`${MEMBERS_PATH}/upload`} variant="button" buttonVariant="secondary">
                Upload members
              </Link>
              <Link to={`${MEMBERS_PATH}/new`} variant="button">
                Add a member
              </Link>
            </div>
          )
        }
      />
      <div role="search" aria-label="Find members" className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SearchInput
          label="Search members"
          placeholder="Name, phone or email"
          onSearch={searchFor}
          className="sm:col-span-2 lg:col-span-2"
        />
        <Select
          label="Glory Team"
          options={GLORY_TEAM_FILTER}
          value={state.gloryTeam}
          onChange={set('glory_team')}
        />
        <UnitFilter value={state.unit} onChange={set('unit')} />
        {withSignIn && (
          <Select label="Sign-in" options={ACCOUNT_FILTER} value={state.account} onChange={set('account')} />
        )}
        <Select label="Status" options={STATUSES} value={state.status} onChange={set('status')} />
        <Select label="Sort" options={SORTS} value={state.sort} onChange={set('sort')} />
        <AssignedToFilter
          isLeader={seesAllPeople(me)}
          label="Followed up by"
          mineLabel="Followed up by me"
          value={state.assignedTo}
          onChange={set('assigned_to')}
        />
        <div className="flex items-end">
          <Switch
            label="New members only"
            isSelected={state.isNew === NEW}
            onChange={(on) => set('new_members')(on ? NEW : ALL)}
          />
        </div>
      </div>
      <MemberList
        state={state}
        countryCode={me.church.country_code}
        withSignIn={withSignIn}
        isAdmin={isAdmin}
        onPageChange={set('page')}
        selected={selected}
        onSelectedChange={setSelected}
        onAddToUnit={() => setJoining(true)}
      />
      <AddToUnitDialog
        people={[...selected.values()]}
        isOpen={joining}
        onClose={() => setJoining(false)}
        onAdded={() => setSelected(new Map())}
      />
      {isAdmin && (
        <InviteAccountDialog
          countryCode={me.church.country_code}
          isOpen={inviting || invitingFromLink}
          onOpenChange={(open) => {
            setInviting(open);
            if (!open) closeNewParam();
          }}
        />
      )}
    </>
  );
}
