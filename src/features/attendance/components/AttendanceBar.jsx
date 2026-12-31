import { cn } from '@/lib/cn';
import { formatCount } from '@/lib/format/format';
import { GROUPS, inPersonOf, shareOf } from '../utils/attendance';

/**
 * Who came in person: one bar split into men, women and children, and the
 * list of the three with their numbers (the bar is a picture of that list,
 * so it's hidden from screen readers and never read on colour alone).
 * With `shares`, each number has its share of the whole beside it. The
 * three wrap as whole items, so four-figure numbers never run off a phone.
 * @param {{ numbers: { men: number, women: number, children: number }, shares?: boolean }} props
 */
export function AttendanceBar({ numbers, shares = false }) {
  const whole = inPersonOf(numbers);
  const filled = GROUPS.filter(({ key }) => numbers[key] > 0);

  return (
    <div className="flex flex-col gap-3">
      <div aria-hidden="true" className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-surface-muted">
        {filled.map(({ key, color }) => (
          <span
            key={key}
            className={cn('h-full rounded-full', color)}
            style={{ width: `${(numbers[key] / whole) * 100}%` }}
          />
        ))}
      </div>
      <ul aria-label="Who came in person" className="flex flex-wrap gap-x-4 gap-y-1.5">
        {GROUPS.map(({ key, label, color }) => (
          <li key={key} className="flex items-center gap-2 text-caption whitespace-nowrap text-ink-muted">
            <span aria-hidden="true" className={cn('size-2.5 shrink-0 rounded-full', color)} />
            <span>{label}</span>
            <span className="font-semibold text-ink tabular-nums">{formatCount(numbers[key])}</span>
            {shares && <span className="tabular-nums">({shareOf(numbers[key], whole)}%)</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
