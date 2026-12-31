import { Cake } from 'lucide-react';
import { Badge } from '@/components/ui/Badge/Badge';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Panel } from '@/components/ui/Panel/Panel';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { couldNotLoad } from '@/lib/api/queries';
import { formatChurchDay } from '@/lib/format/format';
import { useTeamBirthdays } from '../api/useMyHome';

const ROW =
  'flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 first:border-t-0 first:pt-0';

/** The Glory Team's birthdays this month, on every Glory Team member's Home (phase F; owner, 2026-12-10). */
export function BirthdaysPanel() {
  const birthdays = useTeamBirthdays();

  let body;
  if (birthdays.isPending)
    body = Array.from({ length: 3 }, (_, index) => (
      <div key={index} data-skeleton-birthday="" aria-hidden="true" className={ROW}>
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-4 w-20" />
      </div>
    ));
  else if (couldNotLoad(birthdays))
    body = <ErrorState error={birthdays.error} onRetry={() => birthdays.refetch()} />;
  else if (birthdays.data.length === 0)
    body = <p className="text-ui text-ink-muted">No birthdays in the Glory Team this month.</p>;
  else
    body = (
      <ul aria-label="Birthdays" className="flex flex-col gap-2.5">
        {birthdays.data.map((birthday) => (
          <li key={birthday.account_id} className={ROW}>
            <span className="min-w-0 text-ui font-medium text-ink wrap-break-word">{birthday.name}</span>
            {birthday.today ? (
              <Badge tone="brand" size="xs" icon={Cake}>
                Today
              </Badge>
            ) : (
              <span className="text-caption text-ink-muted">{formatChurchDay(birthday.date)}</span>
            )}
          </li>
        ))}
      </ul>
    );

  return (
    <Panel icon={Cake} title="Birthdays this month">
      <div className="flex flex-col gap-2.5">{body}</div>
    </Panel>
  );
}
