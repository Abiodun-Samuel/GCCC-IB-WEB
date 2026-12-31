import { Newspaper } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge/Badge';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { Pagination } from '@/components/ui/Pagination/Pagination';
import { RelativeTime } from '@/components/ui/RelativeTime/RelativeTime';
import { Select } from '@/components/ui/Select/Select';
import { TableSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { Table } from '@/components/ui/Table/Table';
import { couldNotLoad } from '@/lib/api/queries';
import { formatCount, formatDateTime } from '@/lib/format/format';
import { useNewsletters } from '../api/useNewsletters';
import { NEWSLETTER_FILTER, NEWSLETTER_STATUS, goesTo } from '../utils/labels';
import { newsletterPath } from '../utils/paths';
import { NewsletterRowActions } from './NewsletterRowActions';

const NONE = <span className="text-ink-muted">–</span>;

/** When it went, goes or was last changed. */
function When({ newsletter, timeZone }) {
  if (newsletter.status === 'scheduled') return `Sends ${formatDateTime(newsletter.send_at, timeZone)}`;
  const [word, iso] = newsletter.status === 'draft' ? ['Changed', newsletter.updated_at] : ['Sent', newsletter.sent_at ?? newsletter.started_at];
  return (
    <>
      {word} <RelativeTime iso={iso} timeZone={timeZone} />
    </>
  );
}

const columnsFor = (timeZone) => [
  {
    key: 'subject',
    header: 'Newsletter',
    primary: true,
    wrap: true,
    cell: (row) => {
      const to = goesTo(row.audience);
      return (
        <span className="flex flex-col items-start gap-0.5">
          {/* Its state goes along, so its page loads in the right shape. */}
          <Link to={newsletterPath(row.id)} state={{ status: row.status }} className="font-semibold">
            {row.subject}
          </Link>
          <span className="text-caption font-normal text-ink-muted">{to ? `To ${to}` : 'Nobody chosen yet'}</span>
        </span>
      );
    },
  },
  { key: 'status', header: 'Status', cell: (row) => <Badge tone={NEWSLETTER_STATUS[row.status]?.tone}>{NEWSLETTER_STATUS[row.status]?.label ?? row.status}</Badge> },
  { key: 'when', header: 'When', cell: (row) => <When newsletter={row} timeZone={timeZone} /> },
  { key: 'sent', header: 'Sent', cell: (row) => (row.started_at ? `${formatCount(row.counts.sent)} of ${formatCount(row.counts.total)}` : NONE) },
  { key: 'left', header: 'Unsubscribed', cell: (row) => (row.started_at ? formatCount(row.counts.unsubscribed) : NONE) },
  { key: 'actions', header: 'Actions', cell: (row) => <NewsletterRowActions newsletter={row} /> },
];

/**
 * The newsletters, newest first (ADR 0067): who each is for (ADR 0069), where
 * it is, how many got it and how many it lost, all of them or by where they are.
 * @param {{ timeZone: string }} props
 */
export function NewsletterList({ timeZone }) {
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const newsletters = useNewsletters({ status: status === 'all' ? undefined : status, page });
  const columns = columnsFor(timeZone);

  const list = () => {
    if (newsletters.isPending) return <TableSkeleton columns={columns} rows={5} caption="Loading newsletters" />;
    if (couldNotLoad(newsletters)) return <ErrorState error={newsletters.error} onRetry={() => newsletters.refetch()} />;
    if (newsletters.data.data.length === 0) {
      return status === 'all' ? (
        <EmptyState icon={Newspaper} title="No newsletters yet" description="Write the first one. It’s kept as a draft until you send it." />
      ) : (
        <EmptyState icon={Newspaper} title="None here" description="Choose another kind to see the rest." />
      );
    }
    return (
      <>
        <Table caption="Newsletters" columns={columns} rows={newsletters.data.data} rowKey={(row) => row.id} />
        <Pagination meta={newsletters.data.meta} onPageChange={setPage} />
      </>
    );
  };

  return (
    <>
      <div className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Select
          label="Show"
          options={NEWSLETTER_FILTER}
          value={status}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        />
      </div>
      {list()}
    </>
  );
}
