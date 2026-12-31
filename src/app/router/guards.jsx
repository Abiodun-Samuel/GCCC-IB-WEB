import { CloudOff, TriangleAlert } from 'lucide-react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { Button } from '@/components/ui/Button/Button';
import { AuthCard } from '@/components/ui/AuthCard/AuthCard';
import { StatusScreen } from '@/components/ui/StatusScreen/StatusScreen';
import { useErrorDetails } from '@/hooks/useErrorDetails';
import { usePageTitle } from '@/hooks/usePageTitle';
import { PageLoading } from '@/app/pages';
import { useSession, useSessionActions } from '@/app/session';

/** The account couldn't load: why, the reference for support, and two ways on (retry, or sign out). */
function SessionError({ session }) {
  const { signOut } = useSessionActions();
  const { offline, message, reference } = useErrorDetails(session.error);

  return (
    <StatusScreen
      icon={offline ? CloudOff : TriangleAlert}
      tone={offline ? 'warning' : 'danger'}
      title="We couldn’t load your account"
      description={message}
      note={reference && `Reference: ${reference}`}
    >
      <Button onClick={session.retry}>Try again</Button>
      {/* The account can't load, so leave on this device even if the server can't be reached. */}
      <Button variant="secondary" onClick={() => signOut({ evenIfUnreachable: true })}>
        Sign out
      </Button>
    </StatusScreen>
  );
}

// Shown inside a layout's <main>, so it is not a landmark itself.
function Forbidden() {
  usePageTitle('No access');
  return (
    <div className="max-w-xl">
      <h1 className="text-title font-semibold text-ink">You don’t have access to this page</h1>
      <p className="mt-2 text-ink-muted">Ask your church admin if you think you should.</p>
    </div>
  );
}

/** Where someone still on their starter password (their phone number) chooses their own (phase B). */
export const CHOOSE_PASSWORD_PATH = '/choose-password';

/**
 * Lets a signed-in account through (optionally only those `allow` lets in, from what
 * /me says they may do: app/session/access.js). Anyone else is sent to the
 * right place; someone on their starter password chooses their own first.
 * Route guards are for the UI only: the API checks too.
 * @param {{ allow?: (me: object) => boolean }} props
 */
export function RequireStaff({ allow }) {
  const session = useSession();
  const location = useLocation();

  if (session.status === 'loading') return <PageLoading />;
  if (session.status === 'error') return <SessionError session={session} />;
  if (session.status === 'signed-out')
    return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />;
  if (session.me.access?.must_change_password && location.pathname !== CHOOSE_PASSWORD_PATH)
    return <Navigate to={CHOOSE_PASSWORD_PATH} replace />;
  if (allow && !allow(session.me)) return <Forbidden />;

  return <Outlet />;
}

/**
 * Where a signed-in visitor goes from a public page: the page that sent them
 * to sign in (`state.from`, an in-app path only), or home.
 */
const returnPath = (from, home) =>
  typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : home;

/**
 * Public pages (sign-in and so on). A signed-in visitor is sent on: this is
 * also how a finished sign-in leaves the sign-in pages, so there's one redirect.
 */
export function PublicOnly() {
  const session = useSession();
  const from = useLocation().state?.from;

  if (session.status === 'staff') return <Navigate to={returnPath(from, '/dashboard')} replace />;
  return <Outlet />;
}

/**
 * Pages opened from an emailed or shared link (set or reset a password,
 * join a church). They're for someone who isn't signed in: a signed-in visitor
 * is told who they're signed in as and can sign out to use the link, rather
 * than being sent home without a word.
 */
export function SignedOutForLink() {
  const session = useSession();
  const { signOut } = useSessionActions();

  if (session.status === 'loading') return <PageLoading />;
  if (session.status === 'staff') {
    const name = session.me.account.name;
    return (
      <AuthCard
        title={`You’re signed in as ${name}`}
        description="This link is for someone who isn’t signed in on this device. Sign out to use it."
      >
        <Button onClick={() => signOut({ evenIfUnreachable: true })}>Sign out</Button>
      </AuthCard>
    );
  }
  return <Outlet />;
}
