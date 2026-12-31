import { CircleCheck, CircleDashed } from 'lucide-react';
import { Badge } from '@/components/ui/Badge/Badge';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';

/**
 * Whether something email depends on is set up, and a few words on how it's
 * going: ZeptoMail's reports (ADR 0059), and reading the newsletter's own
 * mailbox (ADR 0069).
 * @param {{ isSetUp: boolean, children?: React.ReactNode }} props
 */
export function SetUpState({ isSetUp, children }) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-ui text-ink">
      <Badge tone={isSetUp ? 'success' : 'neutral'} icon={isSetUp ? CircleCheck : CircleDashed}>
        {isSetUp ? 'Set up' : 'Not set up'}
      </Badge>
      {children && <span className="min-w-0">{children}</span>}
    </p>
  );
}

/** The same line while it loads. */
export function SetUpStateSkeleton() {
  return (
    <div data-skeleton-row="" className="flex items-center gap-3">
      <Skeleton className="h-6 w-24 rounded-full" />
      <Skeleton className="h-4 w-64 max-w-full" />
    </div>
  );
}
