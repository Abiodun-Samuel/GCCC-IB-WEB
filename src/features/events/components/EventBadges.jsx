import { Badge } from '@/components/ui/Badge/Badge';
import { cn } from '@/lib/cn';
import { DRAFT, REGISTERED, TIMING } from '../utils/labels';

/**
 * Where an event is in time, and when they apply: a draft (admins), and
 * whether the reader registered.
 * @param {{ event: { timing: string, published: boolean, registered?: boolean }, size?: 'sm' | 'md' }} props
 *   `md` in the event's banner.
 */
export function EventBadges({ event, size = 'sm' }) {
  const timing = TIMING[event.timing] ?? TIMING.upcoming;
  return (
    <span className={cn('flex flex-wrap items-center', size === 'md' ? 'gap-2' : 'gap-1.5')}>
      <Badge tone={timing.tone} icon={timing.icon} size={size}>
        {timing.label}
      </Badge>
      {!event.published && (
        <Badge tone={DRAFT.tone} icon={DRAFT.icon} size={size}>
          {DRAFT.label}
        </Badge>
      )}
      {event.registered && (
        <Badge tone={REGISTERED.tone} icon={REGISTERED.icon} size={size}>
          {REGISTERED.label}
        </Badge>
      )}
    </span>
  );
}
