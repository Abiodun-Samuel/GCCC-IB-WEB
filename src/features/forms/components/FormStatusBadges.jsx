import { Megaphone } from 'lucide-react';
import { Badge } from '@/components/ui/Badge/Badge';
import { cn } from '@/lib/cn';
import { FORM_STATUS } from '../utils/labels';

/**
 * A form's state, and for a testimony whose sender would share it in church,
 * that too: the one choice admins act on beyond reading.
 * @param {{ status: 'open' | 'done', wantsToShare: boolean | null, size?: 'sm' | 'md' }} props
 *   `md` in a form's banner.
 */
export function FormStatusBadges({ status, wantsToShare, size = 'sm' }) {
  const look = FORM_STATUS[status] ?? FORM_STATUS.open;
  return (
    <span className={cn('flex flex-wrap items-center', size === 'md' ? 'gap-2' : 'gap-1.5')}>
      <Badge tone={look.tone} icon={look.icon} size={size}>
        {look.label}
      </Badge>
      {wantsToShare && (
        <Badge tone="warning" icon={Megaphone} size={size}>
          Would share it
        </Badge>
      )}
    </span>
  );
}
