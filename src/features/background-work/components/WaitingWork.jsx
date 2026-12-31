import { Send } from 'lucide-react';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { CompactStats, CompactStatsSkeleton } from '@/components/ui/CompactStats/CompactStats';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { formatCount } from '@/lib/format/format';
import { useRunScheduledTask } from '../api/useBackgroundWork';
import { shortMoment } from '../utils/when';

const GRID = 'grid-cols-1 sm:grid-cols-3';
const ROW = 'mt-4 flex flex-wrap items-center justify-between gap-3';

/**
 * The work waiting in the queue (ADR 0057): due now, being sent, and waiting
 * for later (a retry or a pause between batches), with "Send waiting now".
 * @param {{ queue: { due: number, sending: number, later: number, next_at: string | null }, timeZone: string }} props
 */
export function WaitingWork({ queue, timeZone }) {
  const toast = useToast();
  const run = useRunScheduledTask();

  const sendNow = () =>
    run.mutate('send-waiting-emails', {
      onSuccess: () => toast.success('Sending waiting work now.'),
      onError: (error) => toast.error(errorMessage(error)),
    });

  return (
    <Card>
      <CompactStats
        label="Waiting work"
        className={GRID}
        stats={[
          { label: 'Due now', value: formatCount(queue.due) },
          { label: 'Being sent', value: formatCount(queue.sending) },
          { label: 'Waiting for later', value: formatCount(queue.later) },
        ]}
      />
      <div className={ROW}>
        <p className="min-w-64 flex-1 text-caption text-ink-muted">
          {queue.next_at ? `The next is due at ${shortMoment(queue.next_at, timeZone)}.` : 'Nothing is waiting for later.'}
        </p>
        <Button size="sm" variant="secondary" loading={run.isPending} onClick={sendNow}>
          <Send className="size-4" aria-hidden="true" />
          Send waiting now
        </Button>
      </div>
    </Card>
  );
}

/** The same card while the page loads: three numbers, the line and the button. */
export function WaitingWorkSkeleton() {
  return (
    <Card aria-hidden="true">
      <CompactStatsSkeleton count={3} className={GRID} />
      <div className={ROW}>
        <Skeleton className="h-4 w-48" />
        <Skeleton control="sm" className="w-40" />
      </div>
    </Card>
  );
}
