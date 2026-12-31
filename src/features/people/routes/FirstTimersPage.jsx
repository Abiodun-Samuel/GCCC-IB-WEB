import { HeartHandshake } from 'lucide-react';
import { useState } from 'react';
import { addsPeople, seesAllPeople, seesFirstTimers, useSession } from '@/app/session';
import { Link } from '@/components/ui/Link/Link';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { SearchInput } from '@/components/ui/SearchInput/SearchInput';
import { Select } from '@/components/ui/Select/Select';
import { TabLabel } from '@/components/ui/Tabs/TabLabel';
import { Tabs } from '@/components/ui/Tabs/Tabs';
import { FirstTimerFormCard } from '@/features/church';
import { ALL, useListParams, withAll } from '@/hooks/useListParams';
import { useStatusWords } from '../api/useFollowUpStatuses';
import { usePeople } from '../api/usePeople';
import { AssigneePicker, ME, UNASSIGNED_FILTER } from '../components/AssignedToFilter';
import { FirstTimerList } from '../components/FirstTimerList';
import { WelcomeEmailDialog } from '../components/WelcomeEmailDialog';
import { FIRST_TIMERS_PATH } from '../utils/paths';
import { SOURCE_OPTIONS, STATUSES, STOPPED } from '../utils/labels';

const SORTS = [
  { value: '-created_at', label: 'Newest first' },
  { value: 'created_at', label: 'Oldest first' },
  { value: 'name', label: 'Name A–Z' },
  { value: '-name', label: 'Name Z–A' },
];
/** People not welcomed yet (2E, ADR 0023): the API's `filter[welcome]=waiting`. */
const WAITING = 'waiting';
const WELCOME_FILTER = withAll('Any', [{ value: WAITING, label: 'Not welcomed yet' }]);
/** Nobody has contacted them for a week (round 3A): the API's `filter[quiet]=1`, and the Monday email's link. */
const QUIET = '1';
const CONTACT_FILTER = withAll('Any', [{ value: QUIET, label: 'Not contacted for a week' }]);
/** They haven't come to church in two weeks (phase P): the API's `filter[away]=1`, and the reminder's link. */
const AWAY = '1';
const LAST_CAME_FILTER = withAll('Any time', [{ value: AWAY, label: 'Over 2 weeks ago' }]);
/** Two-week visits (phase C): due by today or later, or overdue; the API's `filter[visit]`, and the reminders' link. */
const VISIT_FILTER = withAll('Any', [
  { value: 'due', label: 'Due' },
  { value: 'overdue', label: 'Overdue' },
]);
const VISIT_VALUES = new Set(VISIT_FILTER.map((option) => option.value));

/** The list's filters, read from the URL. */
const readFilters = (read) => ({
  journey: read('journey', ALL),
  source: read('source', ALL),
  assignedTo: read('assigned_to', ALL),
  welcome: read('welcome', ALL) === WAITING ? WAITING : ALL,
  quiet: read('quiet', ALL) === QUIET ? QUIET : ALL,
  away: read('away', ALL) === AWAY ? AWAY : ALL,
  visit: VISIT_VALUES.has(read('visit', ALL)) ? read('visit', ALL) : ALL,
  status: read('status', 'open') === STOPPED ? STOPPED : 'open',
  sort: read('sort', '-created_at'),
});

/** The two tabs (phase Q): every first timer, and the viewer's own (the address's `assigned_to=me`, as Home links). */
const TABS = [
  { id: 'all', label: 'All' },
  { id: 'mine', label: 'Mine' },
];

/** The filters the API is asked for: only those away from their first choice. */
const toQuery = (state) => {
  const chosen = (value) => (value === ALL ? undefined : value);
  return {
    membership: 'first_timer',
    journey: chosen(state.journey),
    source: chosen(state.source),
    assignedTo: chosen(state.assignedTo),
    welcome: chosen(state.welcome),
    quiet: chosen(state.quiet),
    away: chosen(state.away),
    visit: chosen(state.visit),
    status: state.status,
    search: state.search || undefined,
    sort: state.sort,
    page: state.page,
  };
};

/**
 * First timers (phase O, was Follow-up): however they came (the form, an
 * upload, or added by hand). Admins and the whole Follow-up unit see every
 * one, with a tab for their own (phase Q; owner, 2026-12-17); anyone else who
 * was given someone sees only those. At the top, the first-timer form to show
 * or send to a visitor. Members have their own page. Search by name or exact
 * phone, and filters. Only those who add people see the form, Add and Upload.
 */
export function FirstTimersPage() {
  const { me } = useSession();
  const isLeader = seesAllPeople(me);
  const seesAll = seesFirstTimers(me);
  const canAdd = addsPeople(me);
  const { state, set, searchFor } = useListParams(readFilters);
  const words = useStatusWords();
  const people = usePeople(toQuery(state));
  // Who's ticked, to email (2C item 1) or welcome (ADR 0061): kept while the tab, filters or page change.
  const [selected, setSelected] = useState(() => new Map());
  const [welcoming, setWelcoming] = useState(false);
  const mine = state.assignedTo === ME;
  const counts = people.data?.meta.counts;

  const panel = (
    <>
      <div
        role="search"
        aria-label="Find first timers"
        className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5"
      >
        <SearchInput
          label="Search first timers"
          placeholder="Name or phone number"
          defaultValue={state.search}
          onSearch={searchFor}
          className="lg:col-span-3 xl:col-span-1"
        />
        <Select
          label="Journey"
          options={withAll('Any status', words.journeyOptions)}
          value={state.journey}
          onChange={set('journey')}
        />
        <Select
          label="How they came"
          options={withAll('Any way', SOURCE_OPTIONS)}
          value={state.source}
          onChange={set('source')}
        />
        <Select label="Welcome" options={WELCOME_FILTER} value={state.welcome} onChange={set('welcome')} />
        <Select label="Status" options={STATUSES} value={state.status} onChange={set('status')} />
        <Select label="Sort" options={SORTS} value={state.sort} onChange={set('sort')} />
        <Select label="Contact" options={CONTACT_FILTER} value={state.quiet} onChange={set('quiet')} />
        <Select label="Visit" options={VISIT_FILTER} value={state.visit} onChange={set('visit')} />
        <Select label="Last came" options={LAST_CAME_FILTER} value={state.away} onChange={set('away')} />
        {/* Leaders see each account's; the rest of the unit, those nobody has yet. */}
        {seesAll && !mine && isLeader && (
          <AssigneePicker label="Assigned to" value={state.assignedTo} onChange={set('assigned_to')} />
        )}
        {seesAll && !mine && !isLeader && (
          <Select label="Assigned to" options={UNASSIGNED_FILTER} value={state.assignedTo} onChange={set('assigned_to')} />
        )}
      </div>
      <FirstTimerList
        people={people}
        state={state}
        timeZone={me.church.timezone}
        isLeader={isLeader}
        canAdd={canAdd}
        onPageChange={set('page')}
        selected={selected}
        onSelectedChange={setSelected}
        onWelcome={() => setWelcoming(true)}
      />
    </>
  );

  return (
    <>
      <PageHeader
        title="First timers"
        icon={HeartHandshake}
        description={seesAll ? 'Everyone who has visited and is being followed up.' : 'The first timers assigned to you.'}
        actions={
          canAdd && (
            <div className="flex flex-wrap gap-3">
              <Link to={`${FIRST_TIMERS_PATH}/upload`} variant="button" buttonVariant="secondary">
                Upload a list
              </Link>
              <Link to={`${FIRST_TIMERS_PATH}/new`} variant="button">
                Add a first timer
              </Link>
            </div>
          )
        }
      />
      {canAdd && <FirstTimerFormCard className="mb-6" />}
      {seesAll ? (
        // Only the open tab's panel is drawn, so the list is drawn once.
        <Tabs
          label="First timers"
          selectedKey={mine ? 'mine' : 'all'}
          onSelectionChange={(tab) => set('assigned_to')(tab === 'mine' ? ME : ALL)}
          items={TABS.map((tab) => ({
            id: tab.id,
            label: <TabLabel label={tab.label} count={counts?.[tab.id]} noun="followed up" />,
            content: panel,
          }))}
        />
      ) : (
        panel
      )}
      <WelcomeEmailDialog
        people={[...selected.values()].filter((person) => person.can_welcome)}
        ticked={selected.size}
        isOpen={welcoming}
        onClose={() => setWelcoming(false)}
        onSent={() => setSelected(new Map())}
      />
    </>
  );
}
