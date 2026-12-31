import { Cake, Info, SearchX } from 'lucide-react';
import { runsChurch, seesAllPeople, useSession } from '@/app/session';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { Link } from '@/components/ui/Link/Link';
import { SearchInput } from '@/components/ui/SearchInput/SearchInput';
import { Select } from '@/components/ui/Select/Select';
import { StatusStrip } from '@/components/ui/StatusStrip/StatusStrip';
import { AssignedToFilter } from '@/features/people';
import { UnitFilter } from '@/features/units';
import { ALL, useListParams } from '@/hooks/useListParams';
import { formatMonth, todayIn } from '@/lib/format/format';
import { useBirthdays } from '../api/useBirthdays';
import { DAYS, DAYS_FILTER, EMAIL_FILTER, MEMBERSHIP_FILTER, choiceOr, monthOrThis } from '../utils/birthdays';
import { BirthdayTable } from './BirthdayTable';
import { MonthBar } from './MonthBar';

/** The list's filters, read from the URL. */
const readFilters = (read) => ({
  month: read('month', ''),
  days: choiceOr(DAYS_FILTER, read('when', ALL)),
  membership: choiceOr(MEMBERSHIP_FILTER, read('membership', ALL)),
  unit: read('unit', ALL),
  assignedTo: read('assigned_to', ALL),
  email: choiceOr(EMAIL_FILTER, read('email', ALL)),
});

const chosen = (value) => (value === ALL ? undefined : value);

/** True when the list shows everyone born on its days. */
const isUnfiltered = (state) =>
  state.search === '' && [state.membership, state.unit, state.assignedTo, state.email].every((value) => value === ALL);

/**
 * The birthdays of a month, today or the days ahead (phase Q item 3; ADR
 * 0059), by day, each with the email it gets: search by name, phone or
 * email, and filter by who they are, their unit, who follows them up and
 * the email. All but the search is in the address, so a link or a reload
 * keeps it.
 */
export function BirthdaysTab() {
  const { me } = useSession();
  const { state, set, searchFor } = useListParams(readFilters);
  const thisMonth = todayIn(me.church.timezone).slice(0, 7);
  const month = monthOrThis(state.month, thisMonth);
  const days = DAYS[state.days] ?? null;
  const words = days ? days.words : `in ${formatMonth(month)}`;
  const birthdays = useBirthdays({
    ...(days ? { when: state.days } : { month }),
    filter: {
      membership: chosen(state.membership),
      unit: chosen(state.unit),
      assigned_to: chosen(state.assignedTo),
      email: chosen(state.email),
    },
    search: state.search || undefined,
    page: state.page,
  });
  const meta = birthdays.data?.meta;

  return (
    <div className="flex flex-col gap-5">
      <div role="search" aria-label="Find birthdays" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SearchInput label="Search birthdays" placeholder="Name, phone or email" onSearch={searchFor} className="sm:col-span-2" />
        <Select label="Days" options={DAYS_FILTER} value={state.days} onChange={set('when')} />
        <Select label="People" options={MEMBERSHIP_FILTER} value={state.membership} onChange={set('membership')} />
        <UnitFilter value={state.unit} onChange={set('unit')} />
        <Select label="Birthday email" options={EMAIL_FILTER} value={state.email} onChange={set('email')} />
        <AssignedToFilter
          isLeader={seesAllPeople(me)}
          label="Followed up by"
          mineLabel="Followed up by me"
          value={state.assignedTo}
          onChange={set('assigned_to')}
        />
      </div>
      <MonthBar
        month={month}
        thisMonth={thisMonth}
        days={days?.label}
        sendTime={meta?.send_time ?? null}
        onChange={(next) => set('month')(next === thisMonth ? null : next)}
      />
      {meta && !meta.greeting_on && (
        <StatusStrip tone="info" icon={Info} title="The general birthday greeting is off, so only personal emails go.">
          {runsChurch(me) ? (
            <>
              Turn it on in <Link to="/dashboard/settings/notifications">Notification settings</Link>.
            </>
          ) : null}
        </StatusStrip>
      )}
      <BirthdayTable
        list={birthdays}
        caption={`Birthdays ${words}`}
        empty={
          isUnfiltered(state) ? (
            <EmptyState icon={Cake} title={`No birthdays ${words}`} description="People show here once their birthday is on their page." />
          ) : (
            <EmptyState icon={SearchX} title="No one matches" description="Try other filters or another search." />
          )
        }
        onPageChange={set('page')}
      />
    </div>
  );
}
