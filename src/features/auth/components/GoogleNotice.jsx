import { useSearchParams } from 'react-router';
import { Alert } from '@/components/ui/Alert/Alert';

const MESSAGES = {
  cancelled: 'You didn’t finish signing in with Google.',
  expired: 'That took too long. Try Continue with Google again.',
  no_account:
    'That Google account isn’t linked to an active account here. Sign in with your email and password, or ask your admin.',
  failed: 'We couldn’t sign you in with Google. Try again, or use your email and password.',
};

/** Why a Google sign-in came back to the sign-in page (`?google=`, ADR 0017). */
export function GoogleNotice() {
  const [params] = useSearchParams();
  const reason = params.get('google');
  const message = MESSAGES[reason];
  if (!message) return null;

  return (
    <Alert variant={reason === 'cancelled' ? 'info' : 'error'} className="mb-5">
      {message}
    </Alert>
  );
}
