import { CalendarHeart, X } from 'lucide-react';
import { Button } from '@/components/ui/Button/Button';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Panel } from '@/components/ui/Panel/Panel';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { useToast } from '@/components/ui/Toast/Toast';
import { couldNotLoad } from '@/lib/api/queries';
import { errorMessage } from '@/lib/api/errorMessage';
import { formatChurchDate } from '@/lib/format/format';
import { useUnpinVerse, useVersePins } from '../api/useVerses';

/**
 * The days a verse was chosen for, from today on (phase M), each with the way
 * to let that day go back to the verses' turn.
 */
export function ChosenDays() {
  const toast = useToast();
  const pins = useVersePins();
  const unpin = useUnpinVerse();

  let body;
  if (pins.isPending)
    body = (
      <ul aria-hidden="true" className="flex flex-col divide-y divide-line">
        {[0, 1].map((row) => (
          <li key={row} className="flex items-center gap-3 py-2.5">
            <span className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-40" />
            </span>
            <Skeleton control="sm" className="w-20" />
          </li>
        ))}
      </ul>
    );
  else if (couldNotLoad(pins)) body = <ErrorState error={pins.error} onRetry={() => pins.refetch()} />;
  else if (pins.data.length === 0)
    body = <p className="text-ui text-ink-muted">No days chosen. Each day takes the next shown verse in turn.</p>;
  else
    body = (
      <ul className="flex flex-col divide-y divide-line">
        {pins.data.map(({ date, verse }) => (
          <li key={date} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
            <span className="flex min-w-48 flex-1 flex-col">
              <span className="text-ui font-semibold text-ink">{formatChurchDate(date)}</span>
              <span className="text-ui text-ink-muted wrap-break-word">{verse.reference}</span>
            </span>
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Remove the verse chosen for ${formatChurchDate(date)}`}
              disabled={unpin.isPending && unpin.variables === date}
              onClick={() => unpin.mutate(date, { onSuccess: () => toast.success('Chosen verse removed'), onError: (error) => toast.error(errorMessage(error)) })}
            >
              <X className="size-4" aria-hidden="true" />
              Remove
            </Button>
          </li>
        ))}
      </ul>
    );

  return (
    <Panel icon={CalendarHeart} title="Chosen days" description="A verse chosen for a day shows that day instead of the next in turn.">
      {body}
    </Panel>
  );
}
