import { buttonClasses } from '@/components/ui/Button/Button';
import { SocialIcon } from '@/components/ui/SocialIcon/SocialIcon';
import { apiUrl } from '@/lib/api/client';
import { useAuthProviders } from '../api/useGoogleSignIn';

/**
 * "Continue with Google" (2C item 2, ADR 0017): a link the browser follows
 * to the API, which sends it to Google and back. Shown only when the API has
 * Google sign-in set up.
 */
export function GoogleButton() {
  const providers = useAuthProviders();
  if (!providers.data?.google) return null;

  return (
    <>
      <div className="flex items-center gap-3 text-caption text-ink-muted" aria-hidden="true">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      <a href={apiUrl('/auth/google/redirect')} className={buttonClasses('secondary', 'md')}>
        <SocialIcon network="google" className="size-4" />
        Continue with Google
      </a>
    </>
  );
}
