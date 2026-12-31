import { HandHeart, HeartHandshake, SearchX } from 'lucide-react';
import { useLocation } from 'react-router';
import { Avatar } from '@/components/ui/Avatar/Avatar';
import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { Pagination } from '@/components/ui/Pagination/Pagination';
import { RelativeTime } from '@/components/ui/RelativeTime/RelativeTime';
import { SelectionBarSkeleton } from '@/components/ui/SelectionBar/SelectionBar';
import { TableSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { Table } from '@/components/ui/Table/Table';
import { ALL } from '@/hooks/useListParams';
import { couldNotLoad } from '@/lib/api/queries';
import { formatDay } from '@/lib/format/format';
import { awaySince, visitState } from '../utils/journey';
import { SOURCE_LABELS, STOPPED } from '../utils/labels';
import { FIRST_TIMERS_PATH, personPath } from '../utils/paths';
import { mayEmail, toSelected, welcomeWaiting } from '../utils/recipients';
import { ME } from './AssignedToFilter';
import { PeopleSelection } from './PeopleSelection';
import { PersonRowActions } from './PersonRowActions';
import { StatusBadge } from './StatusBadge';

/** A first timer's two-week visit under their name (phase C): due by its day, or overdue, in words. */
function VisitLine({ person, timeZone }) {
  const visit = visitState(person, timeZone);
  if (!visit || visit.state === 'done') return null;
  return visit.state === 'overdue' ? (
    <span className="basis-full text-caption font-medium text-warning-ink">
      {`Visit overdue (due by ${formatDay(visit.on)})`}
    </span>
  ) : (
    <span className="basis-full text-caption text-ink-muted">{`Visit due by ${formatDay(visit.on)}`}</span>
  );
}

/** When they last came, under their name, once it's over two weeks ago (phase P). */
function LastCameLine({ person, timeZone }) {
  const since = awaySince(person, timeZone);
  return since ? (
    <span className="basis-full text-caption font-medium text-warning-ink">{`Last came ${formatDay(since)}`}</span>
  ) : null;
}

/** The list's columns; `listPath` is where the person page's back link returns to. */
const columns = (timeZone, listPath = FIRST_TIMERS_PATH, isLeader = false) => [
  {
    key: 'person',
    header: 'Name',
    primary: true,
    // Their face beside their name (phase R): the skeleton draws its circle.
    avatar: true,
    cell: (person) => (
      <span className="flex min-w-0 items-center gap-2.5">
        <Avatar name={person.name} src={person.face_url} size="xs" loading="lazy" />
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <Link to={personPath(person)} state={{ from: listPath }} className="font-semibold wrap-break-word">
            {person.name}
          </Link>
          {welcomeWaiting(person) && (
            <Badge tone="warning" size="xs">
              Not welcomed yet
            </Badge>
          )}
          <VisitLine person={person} timeZone={timeZone} />
          <LastCameLine person={person} timeZone={timeZone} />
        </span>
      </span>
    ),
  },
  {
    key: 'source',
    header: 'How they came',
    cell: (person) => SOURCE_LABELS[person.source] ?? person.source,
  },
  {
    key: 'status',
    header: 'Status',
    // Their journey, or the stop status when stopped (phase C).
    cell: (person) => <StatusBadge journeyStatus={person.journey_status} stopStatus={person.stop_status} />,
  },
  {
    key: 'area',
    header: 'Area',
    cell: (person) => person.area || <span className="text-ink-muted">Not given</span>,
  },
  {
    key: 'assigned_to',
    header: 'Assigned to',
    cell: (person) => person.assigned_to?.name ?? <span className="text-ink-muted">Nobody yet</span>,
  },
  {
    key: 'added',
    header: 'Added',
    cell: (person) => <RelativeTime iso={person.created_at} timeZone={timeZone} />,
  },
  {
    key: 'actions',
    header: 'Actions',
    cell: (person) => <PersonRowActions person={person} isLeader={isLeader} listPath={listPath} />,
  },
];

/** What the empty list says, and where its button goes. */
const EMPTY = {
  title: 'No first timers yet',
  description: 'First timers appear here when they fill in the form, or when they’re added or uploaded.',
  to: `${FIRST_TIMERS_PATH}/new`,
};

/** The viewer's own tab, with nobody in it (phase Q). */
const NONE_MINE = {
  title: 'No one is assigned to you',
  description: 'When you’re given a first timer to follow up, they show here.',
};

/** True when no search and no filter narrows the tab. */
const isUnfiltered = (state) =>
  state.search === '' &&
  [state.journey, state.source, state.welcome, state.quiet, state.away, state.visit].every((value) => value === ALL) &&
  (state.assignedTo === ALL || state.assignedTo === ME);

/**
 * The first timers the filters find (the page asks for them, so its tabs can
 * count them too), in a table to tick, open and act on, 20 a page.
 * @param {{ people: object, state: object, timeZone: string, isLeader: boolean, canAdd: boolean, onPageChange: (page: number) => void, selected: Map<string, object>, onSelectedChange: (next: Map<string, object>) => void, onWelcome: () => void }} props
 *   `people` is the list's query; `onWelcome` sends their welcome to those ticked who can get it (ADR 0061)
 */
export function FirstTimerList({ people, state, timeZone, isLeader, canAdd, onPageChange, selected, onSelectedChange, onWelcome }) {
  const location = useLocation();
  const listPath = `${location.pathname}${location.search}`;

  if (people.isPending) {
    return <TableSkeleton columns={columns(timeZone)} rows={6} selectable toolbar={<SelectionBarSkeleton />} />;
  }
  if (couldNotLoad(people)) return <ErrorState error={people.error} onRetry={() => people.refetch()} />;

  if (people.data.data.length === 0) {
    if (isUnfiltered(state) && state.status === 'open' && state.assignedTo === ME) {
      return <EmptyState icon={HeartHandshake} title={NONE_MINE.title} description={NONE_MINE.description} />;
    }
    if (isUnfiltered(state) && state.status === 'open') {
      return (
        <EmptyState
          icon={HeartHandshake}
          title={EMPTY.title}
          description={EMPTY.description}
          action={
            canAdd && (
              <Link to={EMPTY.to} variant="button">
                Add a first timer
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
            ? 'First timers whose follow-up is stopped, such as those travelling or who moved away, show here.'
            : 'Try other filters or another search.'
        }
      />
    );
  }

  const rows = people.data.data;
  // Ticked people stay ticked across pages; a newly ticked row joins them.
  const select = (keys) => {
    const next = new Map([...selected].filter(([id]) => keys.has(id)));
    for (const row of rows) if (keys.has(row.id) && !next.has(row.id)) next.set(row.id, toSelected(row));
    onSelectedChange(next);
  };

  return (
    <>
      <Table
        toolbar={
          <PeopleSelection rows={rows} selected={selected} onChange={onSelectedChange}>
            {[...selected.values()].some((person) => person.can_welcome) && (
              <Button size="sm" variant="secondary" onClick={onWelcome}>
                <HandHeart className="size-4" aria-hidden="true" />
                Send welcome
              </Button>
            )}
          </PeopleSelection>
        }
        caption="First timers"
        columns={columns(timeZone, listPath, isLeader)}
        rows={rows}
        rowKey={(person) => person.id}
        selection={{
          selectedKeys: new Set(selected.keys()),
          onChange: select,
          rowLabel: (person) => `Select ${person.name}`,
          isSelectable: mayEmail,
        }}
      />
      <Pagination meta={people.data.meta} onPageChange={onPageChange} />
    </>
  );
}
