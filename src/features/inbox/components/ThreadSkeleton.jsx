import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { cn } from '@/lib/cn';

const BUBBLES = [
  { mine: false, size: 'h-10 w-48' },
  { mine: false, size: 'h-14 w-64' },
  { mine: true, size: 'h-10 w-40' },
  { mine: false, size: 'h-10 w-56' },
  { mine: true, size: 'h-14 w-60' },
];

/** A conversation while it loads, under its header: messages on both sides and the box to write in. */
export function ThreadSkeleton() {
  return (
    <div aria-hidden="true" data-skeleton-thread="" className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col justify-end gap-4 overflow-hidden px-4 py-4">
        {BUBBLES.map(({ mine, size }, index) => (
          <Skeleton key={index} data-skeleton-message="" className={cn('max-w-[85%] shrink-0', size, mine ? 'self-end' : 'self-start')} />
        ))}
      </div>
      <div data-skeleton-composer="" className="flex shrink-0 flex-col gap-2 border-t border-line px-4 py-3">
        <Skeleton className="h-5 w-16" />
        <Skeleton className="h-16 w-full" />
        <Skeleton control="md" className="w-24 self-end" />
      </div>
    </div>
  );
}
