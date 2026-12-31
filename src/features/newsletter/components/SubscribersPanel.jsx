import { ChartNoAxesColumn, Download, Users } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { ChartFigure, ChartFigureSkeleton } from '@/components/ui/ChartFigure/ChartFigure';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Pagination } from '@/components/ui/Pagination/Pagination';
import { SearchInput } from '@/components/ui/SearchInput/SearchInput';
import { Select } from '@/components/ui/Select/Select';
import { SelectionBarSkeleton } from '@/components/ui/SelectionBar/SelectionBar';
import { TableSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { couldNotLoad } from '@/lib/api/queries';
import { useExportSubscribers, useSubscribers } from '../api/useSubscribers';
import { GROWTH_FIGURE, SUBSCRIBER_FILTER, growthChart } from '../utils/labels';
import { SubscribersTable, subscriberColumns } from './SubscribersTable';

/** How the list has grown. The page's numbers above say when they can't load, so this then shows nothing. */
function Growth({ overview }) {
  if (overview.isPending) return <ChartFigureSkeleton title={GROWTH_FIGURE.title} icon={ChartNoAxesColumn} />;
  if (couldNotLoad(overview)) return null;
  return (
    <ChartFigure
      {...GROWTH_FIGURE}
      {...growthChart(overview.data.growth)}
      icon={ChartNoAxesColumn}
      empty="Nobody has joined yet. Each month’s numbers show here once someone does."
    />
  );
}

/**
 * Who gets the newsletter (ADR 0067): how the list has grown, then everyone
 * on it, searched by first name or a whole email address, by where they are,
 * and downloaded as a spreadsheet. A search never goes in the address bar.
 * @param {{ overview: object, status: string | null, onStatus: (status: string) => void, timeZone: string }} props
 *   `overview`: the page's query; `status` lives in the page's address
 */
export function SubscribersPanel({ overview, status, onStatus, timeZone }) {
  const toast = useToast();
  const download = useExportSubscribers();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const known = SUBSCRIBER_FILTER.some(({ value }) => value !== 'all' && value === status) ? status : undefined;
  const subscribers = useSubscribers({ status: known, search, page });

  const list = () => {
    if (subscribers.isPending) {
      return <TableSkeleton columns={subscriberColumns(timeZone)} caption="Loading subscribers" selectable toolbar={<SelectionBarSkeleton />} />;
    }
    if (couldNotLoad(subscribers)) return <ErrorState error={subscribers.error} onRetry={() => subscribers.refetch()} />;
    const { data: rows, meta } = subscribers.data;
    if (rows.length === 0) {
      return (
        <EmptyState
          icon={Users}
          title="Nobody here yet"
          description={
            search || known
              ? 'Try another name, a whole email address or another status.'
              : 'People join from the newsletter section on your website, or you can add those who agreed to get it.'
          }
        />
      );
    }
    return (
      <>
        {/* A new list (filter, search, page) starts with nothing ticked. */}
        <SubscribersTable key={JSON.stringify([known, search, page])} rows={rows} timeZone={timeZone} />
        <Pagination meta={meta} onPageChange={setPage} />
      </>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <Growth overview={overview} />
      <div>
        <div role="search" aria-label="Find subscribers" className="mb-5 grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SearchInput
            label="Search subscribers"
            placeholder="First name or whole email"
            onSearch={(term) => {
              setSearch(term);
              setPage(1);
            }}
            className="sm:col-span-2"
          />
          <Select
            label="Status"
            options={SUBSCRIBER_FILTER}
            value={known ?? 'all'}
            onChange={(value) => {
              onStatus(value);
              setPage(1);
            }}
          />
          <Button
            variant="secondary"
            loading={download.isPending}
            onClick={() => download.mutate(known, { onError: (error) => toast.error(errorMessage(error)) })}
          >
            <Download className="size-4" aria-hidden="true" />
            Download
          </Button>
        </div>
        {list()}
      </div>
    </div>
  );
}
