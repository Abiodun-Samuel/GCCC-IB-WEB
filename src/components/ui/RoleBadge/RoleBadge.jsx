import { ShieldCheck, Sprout, UserCog } from 'lucide-react';
import { Badge } from '../Badge/Badge';

const ROLES = {
  admin: { label: 'Admin', icon: UserCog, tone: 'brand' },
  // The stored `worker` role shows as Member (ADR 0022).
  worker: { label: 'Member', icon: Sprout, tone: 'success' },
  super_admin: { label: 'Super admin', icon: ShieldCheck, tone: 'brand' },
};

/**
 * Someone's role, as words with an icon.
 * @param {{ role: 'admin' | 'worker' | 'super_admin', className?: string }} props
 */
export function RoleBadge({ role, className }) {
  const { label, icon: Icon, tone } = ROLES[role] ?? { label: role, icon: UserCog, tone: 'neutral' };

  return (
    <Badge tone={tone} size="xs" className={className}>
      <Icon className="size-3" aria-hidden="true" />
      {label}
    </Badge>
  );
}
