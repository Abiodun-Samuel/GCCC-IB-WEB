import { PenLine, SearchX } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { SearchInput } from '@/components/ui/SearchInput/SearchInput';
import { Select } from '@/components/ui/Select/Select';
import { ALL, useListParams } from '@/hooks/useListParams';
import { usePersonalEmails } from '../api/useBirthdays';
import { EMAIL_STATES, MEMBERSHIP_FILTER, choiceOr } from '../utils/birthdays';
import { BirthdayTable } from './BirthdayTable';

const STATES = Object.entries(EMAIL_STATES).map(([value, { label }]) => ({ value, label }));

/** The list's filters, read from the URL. */
const readFilters = (read) => ({
  standing: choiceOr(STATES, read('state', 'waiting'), 'waiting'),
  membership: choiceOr(MEMBERSHIP_FILTER, read('membership', ALL)),
});

/**
 * Every personal birthday email, whatever the month (ADR 0059; owner,
 * 2026-12-23): those waiting, those sent, and those whose day passed
 * without them, to read, change or take back in one place.
 */
export function PersonalEmailsTab() {
  const { state, set, searchFor } = useListParams(readFilters);
  const { label, emptyTitle, emptyWords } = EMAIL_STATES[state.standing];
  const emails = usePersonalEmails({
    filter: { state: state.standing, membership: state.membership === ALL ? undefined : state.membership },
    search: state.search || undefined,
    page: state.page,
  });
  const unfiltered = state.search === '' && state.membership === ALL;

  return (
    <div className="flex flex-col gap-5">
      <div role="search" aria-label="Find personal emails" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SearchInput label="Search personal emails" placeholder="Name, phone or email" onSearch={searchFor} className="sm:col-span-2" />
        <Select label="Status" options={STATES} value={state.standing} onChange={set('state')} />
        <Select label="People" options={MEMBERSHIP_FILTER} value={state.membership} onChange={set('membership')} />
      </div>
      <BirthdayTable
        list={emails}
        caption={`Personal emails: ${label.toLowerCase()}`}
        anyYear
        empty={
          unfiltered ? (
            <EmptyState icon={PenLine} title={emptyTitle} description={emptyWords} />
          ) : (
            <EmptyState icon={SearchX} title="No one matches" description="Try other filters or another search." />
          )
        }
        onPageChange={set('page')}
      />
    </div>
  );
}
