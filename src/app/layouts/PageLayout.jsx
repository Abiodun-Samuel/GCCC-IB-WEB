import { House } from 'lucide-react';
import { Link, Outlet, useMatches } from 'react-router';
import { Alert } from '@/components/ui/Alert/Alert';
import { BrandMark } from '@/components/ui/BrandMark/BrandMark';
import { APP_NAME } from '@/lib/brand/appName';
import { useSession } from '@/app/session';
import { useChurchProfile } from '@/features/church/api/useChurchProfile';
import { cn } from '@/lib/cn';
import { CONTROL_CLASSES } from './shell/controlClasses';
import { CONTROL_SQUARE } from '@/components/ui/controlSize';
import { SiteFooter } from './SiteFooter';

const ENDED = {
  expired: 'Your session has ended. Sign in again.',
  'password-changed': 'Password changed. Sign in again.',
};

/** Why the session ended (when it wasn't a plain sign-out), on the public pages. */
function SessionEndedNotice() {
  const session = useSession();
  const message = session.status === 'signed-out' ? ENDED[session.reason] : undefined;
  if (!message) return null;
  return (
    <Alert variant="info" className="mb-4">
      {message}
    </Alert>
  );
}

/**
 * The church's mark over the page (round C2: from its details, a block in its
 * place until they load), leading back to the homepage (owner, 2026-12-11).
 */
function ChurchMark({ name, logoUrl, loading, homeLink }) {
  const mark = <BrandMark name={name} logoUrl={logoUrl} loading={loading} />;
  if (!homeLink) return mark;
  return (
    // Named for where it goes, not for its picture ("GCCC Ibadan logo").
    <Link
      to="/"
      aria-label={`${name} homepage`}
      className="rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      {mark}
    </Link>
  );
}

/**
 * The frame for every page outside the website and the dashboard (signing in,
 * passwords, joining, the first-timer form, stopping emails, an address that
 * doesn't exist): the church's mark over the page's AuthCard, and the
 * dashboard's small footer (phase Q).
 */
export function PageLayout() {
  const profile = useChurchProfile();
  const church = profile.data ?? null;
  const name = church?.name ?? APP_NAME;
  const logoUrl = church?.logo_url;
  // Only the sign-in pages lead home: the first-timer form, passed along a church tablet, keeps people on it.
  const homeLink = useMatches().some((match) => match.handle?.homeLink);

  return (
    <div className="relative flex min-h-dvh flex-col bg-canvas">
      {/* A way home from signing in (owner, 2026-12-11), in a row of its own so a wide logo never sits under it. */}
      {homeLink && (
        <div className="px-[max(1rem,env(safe-area-inset-left))] pt-[max(1rem,env(safe-area-inset-top))]">
          <Link
            to="/"
            aria-label="Homepage"
            className={cn(
              CONTROL_CLASSES,
              // A plain link, so its focus ring is the browser's focus-visible (not react-aria's data attribute).
              `focus-visible:ring-2 focus-visible:ring-focus [&_svg]:size-5 ${CONTROL_SQUARE}`,
            )}
          >
            <House aria-hidden="true" />
          </Link>
        </div>
      )}
      <main
        id="main"
        className={cn(
          'flex flex-1 flex-col items-center px-4 pb-10 sm:justify-center',
          homeLink ? 'pt-4' : 'pt-[max(2.5rem,env(safe-area-inset-top))]',
        )}
      >
        {/* A wide card (the first-timer form) widens the column around it. */}
        <div className="w-full max-w-md has-[[data-width=wide]]:max-w-2xl">
          <div className="mb-6 flex justify-center">
            <ChurchMark name={name} logoUrl={logoUrl} loading={profile.isPending} homeLink={homeLink} />
          </div>
          <SessionEndedNotice />
          <Outlet />
        </div>
      </main>
      <SiteFooter name={name} logoUrl={logoUrl} loading={profile.isPending} />
    </div>
  );
}
