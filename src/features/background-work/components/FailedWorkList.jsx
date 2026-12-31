import { CircleCheck, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Pagination } from '@/components/ui/Pagination/Pagination';
import { Skeleton, TableSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { Table } from '@/components/ui/Table/Table';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { couldNotLoad } from '@/lib/api/queries';
import { formatDateTime, plural } from '@/lib/format/format';
import { useDeleteFailedWork, useFailedWork, useRetryFailedWork } from '../api/useBackgroundWork';
import { FailedWorkActions } from './FailedWorkActions';

const BUTTONS = 'mb-3 flex flex-wrap justify-end gap-2';
const pieces = (count) => plural(count, 'piece', 'pieces');

const columns = (timeZone) => [
  { key: 'name', header: 'What', primary: true, cell: (work) => work.name },
  { key: 'reason', header: 'Why it failed', wrap: true, cell: (work) => work.reason },
  { key: 'failed_at', header: 'When', cell: (work) => formatDateTime(work.failed_at, timeZone) },
  { key: 'actions', header: 'Actions', cell: (work) => <FailedWorkActions work={work} /> },
];

/** What "Retry all" and "Delete all" ask first, and say after. */
const ALL = {
  retry: {
    title: 'Retry all failed work?',
    message: 'Each piece is tried again now.',
    confirmLabel: 'Retry all',
    tone: 'default',
    done: (count) => `Trying ${pieces(count)} of failed work again now.`,
  },
  delete: {
    title: 'Delete all failed work?',
    message: 'None of it will be tried again. This can’t be undone.',
    confirmLabel: 'Delete all',
    tone: 'danger',
    done: (count) => `Deleted ${pieces(count)} of failed work.`,
  },
};

/** "Retry all" and "Delete all", each after a check. */
function AllButtons() {
  const toast = useToast();
  const retry = useRetryFailedWork();
  const remove = useDeleteFailedWork();
  const [asking, setAsking] = useState(null);
  const words = asking ? ALL[asking] : ALL.retry;

  const confirm = async () => {
    let count;
    try {
      count = await (asking === 'retry' ? retry : remove).mutateAsync({ all: true });
    } catch (error) {
      toast.error(errorMessage(error));
      throw error; // keeps the check open
    }
    toast.success(words.done(count));
  };

  return (
    <div className={BUTTONS}>
      <Button size="sm" variant="secondary" onClick={() => setAsking('retry')}>
        <RotateCcw className="size-4" aria-hidden="true" />
        Retry all
      </Button>
      <Button size="sm" variant="secondary" onClick={() => setAsking('delete')}>
        <Trash2 className="size-4" aria-hidden="true" />
        Delete all
      </Button>
      <ConfirmDialog
        title={words.title}
        message={words.message}
        confirmLabel={words.confirmLabel}
        tone={words.tone}
        isOpen={asking !== null}
        onOpenChange={(open) => !open && setAsking(null)}
        onConfirm={confirm}
      />
    </div>
  );
}

/**
 * Failed work (ADR 0057), newest first, 20 a page: what it was, why it
 * failed in a line, and when; each retried or deleted, or all at once.
 * @param {{ timeZone: string }} props
 */
export function FailedWorkList({ timeZone }) {
  const [page, setPage] = useState(1);
  const failed = useFailedWork(page);

  if (failed.isPending) {
    return (
      <div aria-hidden="true">
        <div className={BUTTONS}>
          <Skeleton control="sm" className="w-28" />
          <Skeleton control="sm" className="w-28" />
        </div>
        <TableSkeleton columns={columns(timeZone)} rows={3} caption="Loading the failed work" />
      </div>
    );
  }
  if (couldNotLoad(failed)) return <ErrorState error={failed.error} onRetry={() => failed.refetch()} />;

  const { data: rows, meta } = failed.data;
  // The last of a later page was retried or deleted: back to the last page there is.
  if (rows.length === 0 && page > meta.last_page) {
    setPage(Math.max(1, meta.last_page));
    return null;
  }
  if (rows.length === 0) {
    return (
      <EmptyState
        icon={CircleCheck}
        title="Nothing has failed"
        description="Emails and other work that fail after every try show here, to retry or delete."
      />
    );
  }
  return (
    <>
      <AllButtons />
      <Table caption="Failed work" columns={columns(timeZone)} rows={rows} rowKey={(work) => work.id} />
      <Pagination meta={meta} onPageChange={setPage} />
    </>
  );
}
