import { MailWarning } from 'lucide-react';
import { isSuperAdmin, useSession } from '@/app/session';
import { Link } from '@/components/ui/Link/Link';
import { StatusStrip } from '@/components/ui/StatusStrip/StatusStrip';
import { newsletterTab } from '../utils/paths';

const NOT_YET = 'Newsletters can’t go out yet';
const ON_HOLD = 'Newsletters are on hold';

/**
 * Why newsletters can't go out, when they can't (ADR 0067): no mailbox yet,
 * or one that refused our sign-in or everything in the last hour. Nothing otherwise.
 * @param {{ mailbox?: { ready: boolean, on_hold: boolean }, className?: string }} props from GET /newsletters/overview; undefined while it loads
 */
export function MailboxStrip({ mailbox, className }) {
  const { me } = useSession();
  if (!mailbox || (mailbox.ready && !mailbox.on_hold)) return null;

  if (mailbox.ready) {
    return (
      <StatusStrip tone="warning" icon={MailWarning} label={ON_HOLD} title={ON_HOLD} className={className}>
        Their mailbox refused our sign-in, or every email in the last hour. They’re tried again once an hour has passed. If its password was changed, a super admin enters the new one under Settings. If it goes on, ask your web host.
      </StatusStrip>
    );
  }

  const superAdmin = isSuperAdmin(me);
  return (
    <StatusStrip
      tone="warning"
      icon={MailWarning}
      label={NOT_YET}
      title={NOT_YET}
      className={className}
      action={
        superAdmin && (
          <Link to={newsletterTab('settings')} variant="button" buttonVariant="secondary">
            Add the mailbox
          </Link>
        )
      }
    >
      You can write them now. {superAdmin ? 'Add the mailbox they leave from to send them.' : 'A super admin adds the mailbox they leave from, under Settings.'}
    </StatusStrip>
  );
}
