import { MonitorPlay, RefreshCw } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { Button } from '@/components/ui/Button/Button';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { Pagination } from '@/components/ui/Pagination/Pagination';
import { SearchInput } from '@/components/ui/SearchInput/SearchInput';
import { Select } from '@/components/ui/Select/Select';
import { SelectionBarSkeleton } from '@/components/ui/SelectionBar/SelectionBar';
import { TableSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { Tabs } from '@/components/ui/Tabs/Tabs';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { couldNotLoad } from '@/lib/api/queries';
import { useSession } from '@/app/session';
import { isFetching, useFetchSermons, useLatestFetch, useManagedSermons, useSermonGroupChoices, useSermonGroups } from '../api/useSermons';
import { FetchPanel, FetchPanelSkeleton } from '../components/FetchPanel';
import { playlistColumns, PlaylistsTable } from '../components/PlaylistsTable';
import { sermonColumns, SermonsTable } from '../components/SermonsTable';
import { SERMON_DAYS } from '../utils/sermonDays';

const ANY = 'any';
const STATUS = [
  { value: 'all', label: 'All' },
  { value: 'visible', label: 'Showing' },
  { value: 'hidden', label: 'Hidden' },
  { value: 'featured', label: 'On the homepage' },
];
const MONTHS = Array.from({ length: 12 }, (_, index) => ({
  value: String(index + 1),
  label: new Intl.DateTimeFormat('en', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, index, 1))),
}));
/** Every year a sermon on YouTube can be from: 2005 to this one. */
const YEARS = Array.from({ length: new Date().getFullYear() - 2004 }, (_, index) => String(new Date().getFullYear() - index));

/** The page's state in the address: the tab, the list's filters and its page. */
function useAdminParams() {
  const [params, setParams] = useSearchParams();
  const state = {
    tab: params.get('tab') === 'playlists' ? 'playlists' : 'sermons',
    status: STATUS.some((option) => option.value === params.get('status')) ? params.get('status') : 'all',
    group: params.get('group') ?? '',
    day: SERMON_DAYS.some((day) => day.value === params.get('day')) ? params.get('day') : '',
    search: params.get('search') ?? '',
    year: /^\d{4}$/.test(params.get('year') ?? '') ? params.get('year') : '',
    month: params.get('year') && /^(?:[1-9]|1[0-2])$/.test(params.get('month') ?? '') ? params.get('month') : '',
    page: Number(params.get('page')) || 1,
  };
  const set = (key) => (value) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (!value || value === ANY || (key === 'status' && value === 'all') || (key === 'tab' && value === 'sermons')) next.delete(key);
        else next.set(key, String(value));
        if (key === 'year' && (!value || value === ANY)) next.delete('month');
        if (key !== 'page') next.delete('page');
        return next;
      },
      { replace: true },
    );
  return { state, set };
}

function ManagedSermons({ state, set, groups }) {
  const sermons = useManagedSermons({
    status: state.status === 'all' ? undefined : state.status,
    group: state.group,
    day: state.day,
    search: state.search.length >= 2 ? state.search : undefined,
    year: state.year,
    month: state.month,
    page: state.page,
  });

  return (
    <div className="flex flex-col gap-5">
      {/* Six in a row only from 2xl: beside the menu, a narrower search field is mostly under its icon and clear button. */}
      <div role="search" aria-label="Find sermons" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <SearchInput label="Search sermons" placeholder="Words in the title" defaultValue={state.search} onSearch={set('search')} />
        <Select label="Status" options={STATUS} value={state.status} onChange={set('status')} />
        <Select
          label="Playlist"
          options={[
            { value: ANY, label: 'All playlists' },
            ...groups.map((group) => ({ value: group.id, label: group.hidden ? `${group.title} (hidden)` : group.title })),
            { value: 'none', label: 'No playlist' },
          ]}
          value={state.group || ANY}
          onChange={set('group')}
        />
        <Select label="Day" options={[{ value: ANY, label: 'All days' }, ...SERMON_DAYS]} value={state.day || ANY} onChange={set('day')} />
        <Select label="Year" options={[{ value: ANY, label: 'Any year' }, ...YEARS.map((year) => ({ value: year, label: year }))]} value={state.year || ANY} onChange={set('year')} />
        <Select label="Month" options={[{ value: ANY, label: 'Any month' }, ...MONTHS]} value={state.month || ANY} onChange={set('month')} isDisabled={!state.year} />
      </div>
      {sermons.isPending ? (
        <TableSkeleton columns={sermonColumns()} caption="Loading sermons" selectable toolbar={<SelectionBarSkeleton />} />
      ) : couldNotLoad(sermons) ? (
        <ErrorState error={sermons.error} onRetry={() => sermons.refetch()} />
      ) : sermons.data.data.length === 0 ? (
        <EmptyState icon={MonitorPlay} title="No sermons here" description="Fetch them from YouTube, or try another filter." />
      ) : (
        <>
          {/* A new list starts with nothing ticked. */}
          <SermonsTable key={JSON.stringify(state)} rows={sermons.data.data} groups={groups} />
          <Pagination meta={sermons.data.meta} onPageChange={set('page')} />
        </>
      )}
    </div>
  );
}

function Playlists({ page, onPageChange }) {
  const groups = useSermonGroups(page);
  if (groups.isPending) return <TableSkeleton columns={playlistColumns()} caption="Loading playlists" />;
  if (couldNotLoad(groups)) return <ErrorState error={groups.error} onRetry={() => groups.refetch()} />;
  if (groups.data.data.length === 0) {
    return <EmptyState icon={MonitorPlay} title="No playlists yet" description="The channel’s playlists come with the next fetch." />;
  }
  return (
    <div className="flex flex-col gap-5">
      <PlaylistsTable rows={groups.data.data} />
      <Pagination meta={groups.data.meta} onPageChange={onPageChange} />
    </div>
  );
}

/**
 * The church's YouTube sermons, for admins and super admins (owner,
 * 2026-12-11: "admins can fetch now, hide, feature or regroup any video"):
 * how fetching stands, every sermon with what visitors see and its day group
 * (phase S), and the playlists.
 */
export function SermonsAdminPage() {
  const { state, set } = useAdminParams();
  const latest = useLatestFetch();
  const fetchNow = useFetchSermons();
  const choices = useSermonGroupChoices();
  const { me } = useSession();
  const toast = useToast();
  const fetching = isFetching(latest.data?.fetch);
  const groupChoices = choices.data ?? [];

  const start = () => fetchNow.mutate(undefined, { onError: (error) => toast.error(errorMessage(error)) });

  return (
    <>
      <PageHeader
        title="Sermons"
        icon={MonitorPlay}
        description="The church’s YouTube sermons on the website: fetched every Monday morning, grouped by playlist and by day. Hide, feature, move or change the day of any of them."
        actions={
          <>
            <Link to="/sermons" variant="button" buttonVariant="secondary">
              Open the website’s sermons
            </Link>
            <Button onClick={start} loading={fetchNow.isPending} disabled={!latest.data?.configured || fetching}>
              <RefreshCw className="size-4" aria-hidden="true" />
              Fetch now
            </Button>
          </>
        }
      />
      {/* The panel's own Alert is the live region: its words change only when the fetch does. */}
      <div className="mb-6">
        {latest.isPending ? (
          <FetchPanelSkeleton />
        ) : couldNotLoad(latest) ? (
          <ErrorState error={latest.error} onRetry={() => latest.refetch()} />
        ) : (
          <FetchPanel configured={latest.data.configured} fetch={latest.data.fetch} timeZone={me.church.timezone} />
        )}
      </div>
      <Tabs
        label="Sermons and playlists"
        selectedKey={state.tab}
        onSelectionChange={set('tab')}
        items={[
          { id: 'sermons', label: 'Sermons', content: <ManagedSermons state={state} set={set} groups={groupChoices} /> },
          { id: 'playlists', label: 'Playlists', content: <Playlists page={state.page} onPageChange={set('page')} /> },
        ]}
      />
    </>
  );
}
