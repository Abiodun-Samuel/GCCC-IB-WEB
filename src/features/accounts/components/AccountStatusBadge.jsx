import { ACCOUNT_STATUS } from '@/app/session';
import { Badge } from '@/components/ui/Badge/Badge';

/**
 * An account's status in words: Waiting for approval, Invited, Active or Deactivated.
 * @param {{ status: string, size?: 'sm' | 'md' }} props `md` in a sign-in's banner.
 */
export function AccountStatusBadge({ status, size = 'sm' }) {
  const shown = ACCOUNT_STATUS[status] ?? { label: status, tone: 'neutral' };
  return (
    <Badge tone={shown.tone} icon={shown.icon} size={size}>
      {shown.label}
    </Badge>
  );
}
