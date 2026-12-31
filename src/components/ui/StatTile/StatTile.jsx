import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { cn } from '@/lib/cn';
import { formatCount } from '@/lib/format/format';
import { IconBadge } from '../IconBadge/IconBadge';

const LABEL = 'text-micro font-semibold tracking-[0.14em] break-words text-ink-subtle uppercase';
const FOOT_TONES = { neutral: 'text-ink-subtle', warning: 'text-warning-ink', danger: 'text-danger-ink' };

/**
 * One number on a home page (Nurvimo's stat tile), inside a StatBand: an icon
 * and label, the value, a hint, and a footer line over a hairline. With `to`,
 * the label links and the whole card is clickable.
 * @param {{
 *   icon: import('react').ComponentType<{ className?: string }>,
 *   tone?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral',
 *   label: string,
 *   value: number | string,
 *   hint: string,
 *   foot?: React.ReactNode,
 *   footTone?: 'neutral' | 'warning' | 'danger',
 *   to?: string,
 * }} props a number `value` is shown with thousands grouped.
 */
export function StatTile({ icon, tone = 'primary', label, value, hint, foot, footTone = 'neutral', to }) {
  return (
    <div className="group/tile relative flex min-w-0 flex-col gap-3 rounded-control border border-line bg-surface p-4 transition-colors hover:bg-surface-muted">
      <dt className="flex min-w-0 items-center gap-2.5">
        <IconBadge icon={icon} tone={tone} />
        {to ? (
          <Link
            to={to}
            className={cn(
              LABEL,
              'rounded-inner transition-colors group-hover/tile:text-accent after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-focus',
            )}
          >
            {label}
          </Link>
        ) : (
          <span className={LABEL}>{label}</span>
        )}
        {to && (
          <ChevronRight
            className="ml-auto size-4 shrink-0 text-ink-subtle/60 transition-colors group-hover/tile:text-accent"
            aria-hidden="true"
          />
        )}
      </dt>
      <dd className="flex min-w-0 flex-1 flex-col">
        <span className="min-h-[1lh] text-stat font-bold tracking-tight break-words text-ink tabular-nums">
          {typeof value === 'number' ? formatCount(value) : value}
        </span>
        <span className="mt-1.5 min-h-[2lh] text-caption leading-relaxed text-ink-subtle">{hint}</span>
        {foot && (
          <span className="mt-auto block pt-3">
            <span className={cn('block border-t border-line pt-2.5 text-caption leading-normal', FOOT_TONES[footTone])}>{foot}</span>
          </span>
        )}
      </dd>
    </div>
  );
}

/** A StatTile's placeholder, the same size as the real one. */
export function StatTileSkeleton() {
  return (
    <div data-testid="stat-tile-skeleton" className="flex min-w-0 flex-col gap-3 rounded-control border border-line bg-surface p-4">
      <div className="flex items-center gap-2.5">
        <span className="size-9 animate-pulse rounded-control bg-skeleton" />
        <span className="h-2.5 w-20 animate-pulse rounded-control bg-skeleton" />
      </div>
      <span className="h-9 w-16 animate-pulse rounded-control bg-skeleton" />
      <span className="flex min-h-[2lh] flex-col gap-1.5 text-caption">
        <span className="h-3 w-11/12 animate-pulse rounded-control bg-skeleton" />
        <span className="h-3 w-1/2 animate-pulse rounded-control bg-skeleton" />
      </span>
      <span className="block border-t border-line pt-2.5">
        <span className="block h-3 w-28 animate-pulse rounded-control bg-skeleton" />
      </span>
    </div>
  );
}
