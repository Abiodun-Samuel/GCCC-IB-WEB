import { useState } from 'react';
import { Spinner } from '@/components/ui/Spinner/Spinner';
import { useToast } from '@/components/ui/Toast/Toast';
import { useSessionActions } from './SessionProvider';

/**
 * Signing out (2C item 3, 2F item 2): `signingOut` is true while the API
 * answers. When it worked, the session ends (the guards go to sign-in) and a
 * toast says so; when the server can't be reached, you stay signed in where
 * you were, with a toast saying to try again.
 * @returns {{ signingOut: boolean, signOut: (options?: { everywhere?: boolean }) => Promise<void> }}
 */
export function useSignOut() {
  const { signOut } = useSessionActions();
  const toast = useToast();
  const [signingOut, setSigningOut] = useState(false);

  const run = async (options) => {
    setSigningOut(true);
    const { signedOut } = await signOut(options);
    if (signedOut) {
      toast.success('You’re signed out.');
      return;
    }
    setSigningOut(false);
    toast.error('We couldn’t sign you out. Check your connection and try again.');
  };

  return { signingOut, signOut: run };
}

/** Covers the app while signing out, so nothing is clicked half-way. */
export function SigningOutOverlay() {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-canvas/90 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-3 rounded-control border border-line bg-surface px-8 py-6 shadow-lg">
        <Spinner label="Signing you out" className="text-accent" />
        <p className="text-ui font-medium text-ink">Signing you out…</p>
      </div>
    </div>
  );
}
