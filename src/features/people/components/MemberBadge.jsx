import { Sparkles, Sprout, UserCheck } from 'lucide-react';
import { Badge } from '@/components/ui/Badge/Badge';

/**
 * A member in words (phase B), where a first timer shows their journey: in the
 * Glory Team (an admin or in a unit), or a member; then "New member" for
 * their first 8 weeks (phase C). The parent lays the badges out in a row.
 * @param {{ gloryTeam?: boolean, newMember?: boolean, size?: 'xs' | 'sm' | 'md' }} props
 */
export function MemberBadge({ gloryTeam = false, newMember = false, size = 'sm' }) {
  return (
    <>
      {gloryTeam ? (
        <Badge tone="brand" icon={Sparkles} size={size}>
          Glory Team
        </Badge>
      ) : (
        <Badge tone="neutral" icon={UserCheck} size={size}>
          Member
        </Badge>
      )}
      {newMember && (
        <Badge tone="success" icon={Sprout} size={size}>
          New member
        </Badge>
      )}
    </>
  );
}
