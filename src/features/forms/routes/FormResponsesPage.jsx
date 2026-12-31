import { BellRing, Inbox } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router';
import { runsChurch, useSession } from '@/app/session';
import { DatePicker } from '@/components/ui/DatePicker/DatePicker';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { Pagination } from '@/components/ui/Pagination/Pagination';
import { SearchInput } from '@/components/ui/SearchInput/SearchInput';
import { Select } from '@/components/ui/Select/Select';
import { SelectionBarSkeleton } from '@/components/ui/SelectionBar/SelectionBar';
import { TableSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { TabLabel } from '@/components/ui/Tabs/TabLabel';
import { Tabs } from '@/components/ui/Tabs/Tabs';
import { couldNotLoad } from '@/lib/api/queries';
import { todayIn } from '@/lib/format/format';
import { useFormResponses } from '../api/useFormResponses';
import { FormResponsesTable, formColumns } from '../components/FormResponsesTable';
import { formTabs, kindsInWords, SHARE_FILTER, STATUS_FILTER } from '../utils/labels';

const STATUSES = new Set(STATUS_FILTER.map((option) => option.value));
const SHARES = new Set(['yes', 'no']);
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The list's state. Filters and page live in the URL, so the back button
 * and a bell's link keep them; the search term doesn't, so a searched name
 * or phone never lands in the address bar or history. `kinds` are the ones
 * the viewer reads: an address naming another shows all of theirs.
 * @param {string[]} kinds
 */
function useListParams(kinds) {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const read = (key, allowed, fallback) => (allowed(params.get(key)) ? params.get(key) : fallback);
  const state = {
    kind: kinds.length === 1 ? kinds[0] : read('kind', (value) => kinds.includes(value), 'all'),
    status: read('status', (value) => STATUSES.has(value), 'open'),
    share: read('share', (value) => SHARES.has(value), 'any'),
    from: read('from', (value) => DAY.test(value ?? ''), null),
    to: read('to', (value) => DAY.test(value ?? ''), null),
    page: Number(params.get('page')) || 1,
    search,
  };

  /** Sets one value; any change but the page starts again from page 1. */
  const set = (key) => (value) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value === null || value === '' || value === 'all' || value === 'any' || (key === 'status' && value === 'open')) next.delete(key);
        else next.set(key, String(value));
        if (key !== 'page') next.delete('page');
        if (key === 'kind' && value !== 'testimony') next.delete('share');
        return next;
      },
      { replace: true },
    );

  const searchFor = (term) => {
    setSearch(term);
    set('page')(null);
  };

  /** The address's query for another page of the same list. */
  const pageSearch = (page) => {
    const next = new URLSearchParams(params);
    if (page > 1) next.set('page', String(page));
    else next.delete('page');
    const query = next.toString();
    return query ? `?${query}` : '';
  };

  return { state, set, searchFor, pageSearch };
}

/** The open tab's panel: the filters, then the list in whichever state it's in. */
function FormsPanel({ forms, filters, state, timeZone, countryCode, canDelete, onPageChange, pageSearch }) {
  if (forms.isPending) {
    return (
      <>
        {filters}
        <TableSkeleton columns={formColumns(timeZone, countryCode)} caption="Loading form responses" selectable toolbar={<SelectionBarSkeleton />} />
      </>
    );
  }
  if (couldNotLoad(forms)) {
    return (
      <>
        {filters}
        <ErrorState error={forms.error} onRetry={() => forms.refetch()} />
      </>
    );
  }

  const { data: rows, meta } = forms.data;
  return (
    <>
      {filters}
      {rows.length === 0 && meta.current_page > meta.last_page ? (
        // Every form on this page was just marked done or deleted: back to the last page with any.
        <Navigate replace to={{ search: pageSearch(meta.last_page) }} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No forms here"
          description="What people send from the website shows here. Try another status or day."
        />
      ) : (
        <>
          {/* A new list (filters, search, page) starts with nothing ticked. */}
          <FormResponsesTable key={JSON.stringify(state)} rows={rows} timeZone={timeZone} countryCode={countryCode} canDelete={canDelete} />
          <Pagination meta={meta} onPageChange={onPageChange} />
        </>
      )}
    </>
  );
}

/**
 * The website's forms (owner, 2026-12-11, item 7), for admins and whoever is
 * chosen to hear of a kind (phase Q): a tab for each kind they read with how
 * many are open (no tabs for one kind), then filters (status, a testimony's
 * share choice, the days) and a search by name or phone, and the list, where
 * forms are opened, marked done or open again, and, by admins, deleted.
 */
export function FormResponsesPage() {
  const { me } = useSession();
  const kinds = me.access.form_kinds;
  const admin = runsChurch(me);
  const tabs = formTabs(kinds);
  const { state, set, searchFor, pageSearch } = useListParams(kinds);
  const timeZone = me.church.timezone;
  const countryCode = me.church.country_code;
  const today = todayIn(timeZone);
  const forms = useFormResponses({
    // One kind only: the API already sends no other.
    kind: state.kind === 'all' || tabs.length === 1 ? undefined : state.kind,
    status: state.status,
    share: state.kind === 'testimony' && state.share !== 'any' ? state.share : undefined,
    from: state.from ?? undefined,
    to: state.to ?? undefined,
    search: state.search || undefined,
    page: state.page,
  });
  const open = forms.data?.meta.open;

  const filters = (
    // Five across only when each has room for a date field and its two buttons (1024px with touch did not).
    <div role="search" aria-label="Find forms" className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
      <SearchInput label="Search forms" placeholder="Name or phone number" defaultValue={state.search} onSearch={searchFor} className="sm:col-span-2" />
      <Select label="Status" options={STATUS_FILTER} value={state.status} onChange={set('status')} />
      <DatePicker label="From" value={state.from} onChange={set('from')} maxValue={state.to ?? today} optional />
      <DatePicker label="To" value={state.to} onChange={set('to')} minValue={state.from ?? undefined} maxValue={today} optional />
      {state.kind === 'testimony' && <Select label="Sharing" options={SHARE_FILTER} value={state.share} onChange={set('share')} />}
    </div>
  );
  const panel = (
    <FormsPanel
      forms={forms}
      filters={filters}
      state={state}
      timeZone={timeZone}
      countryCode={countryCode}
      canDelete={admin}
      onPageChange={set('page')}
      pageSearch={pageSearch}
    />
  );

  return (
    <>
      <PageHeader
        title="Form responses"
        icon={Inbox}
        description={`${kindsInWords(kinds)} sent from the website. Please keep them private.`}
        actions={
          admin && (
            <Link to="/dashboard/settings/notifications" variant="button" buttonVariant="secondary">
              <BellRing className="size-4" aria-hidden="true" />
              Choose who is told
            </Link>
          )
        }
      />
      {tabs.length === 1 ? (
        panel
      ) : (
        // Only the open tab's panel is drawn, so the list is drawn once.
        <Tabs
          label="Form responses"
          selectedKey={state.kind}
          onSelectionChange={set('kind')}
          items={tabs.map((tab) => ({
            id: tab.id,
            label: <TabLabel label={tab.label} count={open?.[tab.id]} noun="open" />,
            content: panel,
          }))}
        />
      )}
    </>
  );
}
