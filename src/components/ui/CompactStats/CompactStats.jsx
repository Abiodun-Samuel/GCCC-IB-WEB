import { cn } from '@/lib/cn';
import { Skeleton } from '../Skeleton/Skeleton';

const TILE = 'flex min-w-0 flex-col gap-0.5 rounded-control bg-surface-muted px-3 py-2';

/**
 * A few small numbers inside a panel, each under its label, as a list named
 * `label` (phase F's email health, phase G's Trends). Lay the grid out with
 * `className` (columns at each width).
 * @param {{
 *   label: string,
 *   stats: { label: string, value: React.ReactNode, warn?: boolean }[],
 *   className?: string,
 * }} props `warn`: the number is shown in the warning colour (say, failures above 0).
 */
export function CompactStats({ label, stats, className }) {
  return (
    <ul aria-label={label} className={cn('grid gap-3', className)}>
      {stats.map((stat) => (
        <li key={stat.label} className={TILE}>
          <span className="text-caption text-ink-muted">{stat.label}</span>
          <span
            className={cn(
              'text-section font-semibold tabular-nums',
              stat.warn ? 'text-warning-ink' : 'text-ink',
            )}
          >
            {stat.value}
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * CompactStats' placeholder: a tile per number in the same grid.
 * @param {{ count: number, className?: string }} props `className`: the same grid as the loaded list's.
 */
export function CompactStatsSkeleton({ count, className }) {
  return (
    <div aria-hidden="true" className={cn('grid gap-3', className)}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} data-skeleton-compact-stat="" className={TILE}>
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-5.5 w-12" />
        </div>
      ))}
    </div>
  );
}
