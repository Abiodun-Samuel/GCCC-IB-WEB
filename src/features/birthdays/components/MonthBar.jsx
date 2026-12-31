import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/Button/Button';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { cn } from '@/lib/cn';
import { addMonths, formatMonth } from '@/lib/format/format';

/**
 * The month the Birthdays list is on, as its heading, with the months either
 * side and a way back to this month; or the days it shows instead ("Next 7
 * days"); and when the day's birthday emails go, once that's known.
 * @param {{ month: string, thisMonth: string, days?: string | null, sendTime: string | null, onChange: (month: string) => void }} props
 *   months as 'YYYY-MM'; `days` names the days shown in place of a month;
 *   `sendTime` as the app says it ("8:00 am"), null while it loads
 */
export function MonthBar({ month, thisMonth, days = null, sendTime, onChange }) {
  const heading = (
    <h2 aria-live="polite" className={cn('text-section font-semibold text-ink', !days && 'min-w-40 text-center')}>
      {days ?? formatMonth(month)}
    </h2>
  );

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      {days ? (
        heading
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="icon" aria-label="Previous month" onClick={() => onChange(addMonths(month, -1))}>
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Button>
          {heading}
          <Button variant="secondary" size="icon" aria-label="Next month" onClick={() => onChange(addMonths(month, 1))}>
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
          {month !== thisMonth && (
            <Button variant="ghost" onClick={() => onChange(thisMonth)}>
              This month
            </Button>
          )}
        </div>
      )}
      {sendTime ? (
        <p className="text-caption text-ink-muted">Birthday emails go at {sendTime} on the day.</p>
      ) : (
        <Skeleton data-send-time-skeleton="" className="h-4 w-60" />
      )}
    </div>
  );
}
