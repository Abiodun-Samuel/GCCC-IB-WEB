import { CircleCheck, CircleDashed, CircleMinus, CircleX, LoaderCircle } from 'lucide-react';
import { Badge } from '@/components/ui/Badge/Badge';
import { RelativeTime } from '@/components/ui/RelativeTime/RelativeTime';
import { formatSeconds } from '../utils/when';

/** Each way a run can have gone, as its badge. A run that never finished, past its lock, didn't finish. */
const OUTCOMES = {
  running: { label: 'Running', tone: 'brand', icon: LoaderCircle },
  done: { label: 'Done', tone: 'success', icon: CircleCheck },
  failed: { label: 'Failed', tone: 'danger', icon: CircleX },
  skipped: { label: 'Skipped', tone: 'neutral', icon: CircleMinus },
  stopped: { label: 'Didn’t finish', tone: 'warning', icon: CircleDashed },
};

/**
 * How a scheduled task's last run went: its badge, when, how long it took,
 * and why it failed or was skipped.
 * @param {{ last: { started_at: string, finished_at: string | null, running: boolean, outcome: 'done' | 'failed' | 'skipped' | null, seconds: number | null, note: string | null } | null, timeZone: string }} props
 */
export function LastRun({ last, timeZone }) {
  if (!last) return <span className="text-ink-muted">Not run yet</span>;

  const outcome = OUTCOMES[last.running ? 'running' : (last.outcome ?? 'stopped')];
  return (
    <span className="flex flex-col items-start gap-1">
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Badge tone={outcome.tone} icon={outcome.icon} size="xs">
          {outcome.label}
        </Badge>
        <span className="text-caption font-normal text-ink-muted">
          <RelativeTime iso={last.finished_at ?? last.started_at} timeZone={timeZone} />
          {last.seconds !== null && `, took ${formatSeconds(last.seconds)}`}
        </span>
      </span>
      {last.note && <span className="text-caption font-normal text-ink">{last.note}</span>}
    </span>
  );
}
