import { CalendarDays, Video } from 'lucide-react';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Panel } from '@/components/ui/Panel/Panel';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { couldNotLoad } from '@/lib/api/queries';
import { Badge } from '@/components/ui/Badge/Badge';
import { buttonClasses } from '@/components/ui/Button/Button';
import { formatChurchDay, formatClock } from '@/lib/format/format';
import { useNextService } from '../api/useMyHome';

/** "Sun 13 Dec, 9:00 am to 12:00 pm", or only the start when it has no end (phase O). */
const whenWords = (service) =>
  `${formatChurchDay(service.held_on)}, ${formatClock(service.starts_at)}${service.ends_at ? ` to ${formatClock(service.ends_at)}` : ''}`;

/**
 * The church's next service still to come, on everyone's Home (phase F,
 * spec 12); an online one says so and has its link to join (phase O).
 */
export function NextServicePanel() {
  const next = useNextService();

  let body;
  if (next.isPending)
    body = (
      <div aria-hidden="true" className="flex flex-col gap-1.5">
        <Skeleton data-skeleton-service="" className="h-5 w-36" />
        <Skeleton data-skeleton-service="" className="h-4 w-44" />
      </div>
    );
  else if (couldNotLoad(next)) body = <ErrorState error={next.error} onRetry={() => next.refetch()} />;
  else if (next.data === null)
    body = <p className="text-ui text-ink-muted">No service is planned in the next two weeks.</p>;
  else
    body = (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-48 flex-1 flex-col gap-0.5">
          <p className="flex flex-wrap items-center gap-2 text-ui font-semibold text-ink wrap-break-word">
            {next.data.name}
            {next.data.mode === 'online' && <Badge tone="brand">Online</Badge>}
          </p>
          <p className="text-ui text-ink-muted">{whenWords(next.data)}</p>
        </div>
        {next.data.mode === 'online' && next.data.meeting_url && (
          <a
            href={next.data.meeting_url}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClasses('secondary', 'sm')}
          >
            <Video className="size-4" aria-hidden="true" />
            Join online{' '}
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        )}
      </div>
    );

  return (
    <Panel icon={CalendarDays} title="Next service">
      {body}
    </Panel>
  );
}
