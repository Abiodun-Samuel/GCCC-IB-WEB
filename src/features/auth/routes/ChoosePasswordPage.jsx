import { Navigate } from 'react-router';
import { SigningOutOverlay, useSession, useSignOut } from '@/app/session';
import { AuthCard } from '@/components/ui/AuthCard/AuthCard';
import { Button } from '@/components/ui/Button/Button';
import { PasswordForm } from '@/features/account';

const PHONE = {
  label: 'Your phone number',
  hint: 'The one you signed in with.',
  missing: 'Enter your phone number.',
};

/**
 * Choose your own password (phase B): someone signed in with their phone
 * number as a starter password chooses their own before anything else. The
 * API then signs them out everywhere, so they sign in again with it.
 */
export function ChoosePasswordPage() {
  const { me } = useSession();
  const { signingOut, signOut } = useSignOut();

  if (!me.access?.must_change_password) return <Navigate to="/dashboard" replace />;

  return (
    <AuthCard
      title="Choose your own password"
      description="You signed in with your phone number. Choose a password only you know to go on."
    >
      {signingOut && <SigningOutOverlay />}
      <div className="flex flex-col gap-5">
        <PasswordForm current={PHONE} submitLabel="Save password" />
        <Button variant="ghost" className="self-start" onClick={() => signOut()}>
          Sign out
        </Button>
      </div>
    </AuthCard>
  );
}
