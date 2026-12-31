import { staffNav, staffQuickAdd } from '@/app/navigation';
import { useInboxUnreadCount } from '@/features/inbox';
import { useCopyJoinLink } from '@/features/join-requests';
import { NotificationBell, useUnreadCount } from '@/features/notifications';
import { badgeCount } from '@/lib/format/format';
import { runsChurch, SigningOutOverlay, useSession, useSignOut } from '@/app/session';
import { AppShell } from './AppShell';

const INBOX = '/dashboard/inbox';
const NOTIFICATIONS = '/dashboard/notifications';

/**
 * The menu, with what's unread counted beside its page: the inbox's
 * conversations (phase M) and the bell's notifications (phase Q).
 * @param {object} me the /me payload
 * @param {Record<string, number | undefined>} unread how many, by page
 */
const navWithCounts = (me, unread) =>
  staffNav(me).map((item) =>
    unread[item.to] ? { ...item, badge: { text: badgeCount(unread[item.to]), label: `${unread[item.to]} unread` } } : item,
  );

/** The shell; + New can copy the church's join link for those who run the church. */
function StaffShell({ me, account, onSignOut }) {
  const joinLink = useCopyJoinLink();
  const inbox = useInboxUnreadCount();
  const notifications = useUnreadCount();
  const admin = runsChurch(me);

  return (
    <AppShell
      name={me.church.name}
      shortName={me.church.short_name}
      logoUrl={me.church.logo_url}
      account={account}
      accountPath="/dashboard/profile"
      nav={navWithCounts(me, { [INBOX]: inbox.data, [NOTIFICATIONS]: notifications.data })}
      quickAdd={{
        items: staffQuickAdd(me),
        onCopyJoinLink: joinLink.copy,
        onOpen: admin ? joinLink.prefetch : undefined,
      }}
      onSignOut={onSignOut}
      headerExtra={<NotificationBell />}
    />
  );
}

/**
 * The dashboard's frame, for a signed-in account (one of the app's three, with
 * LandingLayout and PageLayout). Rendered inside RequireStaff, so `me`
 * is loaded.
 */
export function DashboardLayout() {
  const { me } = useSession();
  const { signingOut, signOut } = useSignOut();
  const { name, email, role, avatar_url: avatarUrl } = me.account;

  return (
    <>
      <StaffShell me={me} account={{ name, email, role, avatarUrl }} onSignOut={signOut} />
      {signingOut && <SigningOutOverlay />}
    </>
  );
}
