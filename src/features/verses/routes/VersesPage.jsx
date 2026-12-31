import { BookOpen } from 'lucide-react';
import { useState } from 'react';
import { useSession } from '@/app/session';
import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { Pagination } from '@/components/ui/Pagination/Pagination';
import { SearchInput } from '@/components/ui/SearchInput/SearchInput';
import { TableSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { Table } from '@/components/ui/Table/Table';
import { couldNotLoad } from '@/lib/api/queries';
import { useVerses } from '../api/useVerses';
import { ChosenDays } from '../components/ChosenDays';
import { VerseDialog } from '../components/VerseDialog';
import { VerseRowActions } from '../components/VerseRowActions';

const columns = (timeZone) => [
  {
    key: 'reference',
    header: 'Verse',
    primary: true,
    cell: (verse) => (
      <span className="flex flex-wrap items-center gap-2">
        <span className="font-semibold wrap-break-word">{verse.reference}</span>
        {verse.builtin && <Badge size="xs">Built in</Badge>}
        {!verse.active && <Badge size="xs" tone="warning">Hidden</Badge>}
      </span>
    ),
  },
  { key: 'text', header: 'Words', cell: (verse) => <span className="line-clamp-2 wrap-break-word text-ink-muted">{verse.text}</span> },
  { key: 'actions', header: 'Actions', cell: (verse) => <VerseRowActions verse={verse} timeZone={timeZone} /> },
];

/**
 * The verse of the day, for admins and super admins (phase M; owner,
 * 2026-12-11: "Built-in KJV list + admin picks"): the verses take turns a day
 * each; hide any, add the church's own, and choose a verse for a day ahead.
 */
export function VersesPage() {
  const { me } = useSession();
  const timeZone = me.church.timezone;
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const verses = useVerses({ search, page });
  const verseColumns = columns(timeZone);

  let body;
  if (verses.isPending) body = <TableSkeleton columns={verseColumns} rows={6} />;
  else if (couldNotLoad(verses)) body = <ErrorState error={verses.error} onRetry={() => verses.refetch()} />;
  else if (verses.data.data.length === 0)
    body = (
      <EmptyState
        icon={BookOpen}
        title={search ? 'No verse matches' : 'No verses yet'}
        description={search ? 'Try part of the reference, such as Psalm, or a word from the verse.' : 'Add the verses the church shares, a day each.'}
      />
    );
  else
    body = (
      <>
        <Table caption="Verses" columns={verseColumns} rows={verses.data.data} rowKey={(verse) => verse.id} />
        <Pagination meta={verses.data.meta} onPageChange={setPage} />
      </>
    );

  return (
    <>
      <PageHeader
        title="Bible verses"
        icon={BookOpen}
        description="The verse of the day on the homepage and everyone’s Home. Shown verses take turns, a day each; choose one for a special day."
        actions={<Button onClick={() => setAdding(true)}>Add a verse</Button>}
      />
      <div className="flex flex-col gap-8">
        <ChosenDays />
        <div className="flex flex-col gap-4">
          <div role="search" aria-label="Find verses" className="max-w-xl">
            <SearchInput
              label="Search verses"
              placeholder="Reference or words"
              onSearch={(term) => {
                setSearch(term);
                setPage(1);
              }}
            />
          </div>
          {body}
        </div>
      </div>
      {adding && <VerseDialog onClose={() => setAdding(false)} />}
    </>
  );
}
