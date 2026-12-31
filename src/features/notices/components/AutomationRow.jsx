import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { automationWords } from '../utils/notices';

/** An automatic message's row: as a notice's, its name and line, how it goes, and the button beside it. */
const ROW = 'flex flex-wrap items-start gap-x-6 gap-y-3 py-4 first:pt-0 last:pb-0';

/**
 * One automatic message and how it goes (round C2, spec 18.7), with a way to change that.
 * @param {{ automation: { automation: string, label: string, description: string, email: boolean, by_hand: string, send_at: string | null }, onChange: () => void }} props
 */
export function AutomationRow({ automation, onChange }) {
  return (
    <li className={ROW}>
      <div className="flex min-w-64 flex-1 flex-col gap-1">
        <h3 className="text-ui font-semibold text-ink">{automation.label}</h3>
        <p className="text-caption text-ink-muted">{automation.description}</p>
        <ul aria-label={`How ${automation.label} goes`} className="mt-1.5 flex flex-wrap gap-1.5">
          {automationWords(automation).map((words) => (
            <li key={words}>
              <Badge>{words}</Badge>
            </li>
          ))}
        </ul>
      </div>
      <Button
        variant="secondary"
        size="sm"
        onClick={onChange}
        aria-label={`Change how ${automation.label} goes`}
      >
        Change
      </Button>
    </li>
  );
}

/** An AutomationRow while they load: the name, its line, two chips and the button. */
export function AutomationRowSkeleton() {
  return (
    <li data-skeleton-row="" className={ROW}>
      <div className="flex min-w-64 flex-1 flex-col gap-1">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-4 w-full max-w-96" />
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          <Skeleton className="h-6 w-28 rounded-full" />
          <Skeleton className="h-6 w-48 rounded-full" />
        </div>
      </div>
      <Skeleton control="sm" className="w-20" />
    </li>
  );
}
