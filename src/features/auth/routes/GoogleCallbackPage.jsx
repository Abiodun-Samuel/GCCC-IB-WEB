import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useSessionActions } from '@/app/session';
import { AuthCard } from '@/components/ui/AuthCard/AuthCard';
import { Link } from '@/components/ui/Link/Link';
import { Spinner } from '@/components/ui/Spinner/Spinner';
import { errorMessage } from '@/lib/api/errorMessage';
import { isApiError } from '@/lib/api/errors';
import { useGoogleExchange } from '../api/useGoogleSignIn';
import { SIGN_IN_PATHS } from '../utils/paths';

const EXPIRED = 'This sign-in has expired. Try Continue with Google again.';

/**
 * Where Google's trip ends (2C item 2, ADR 0017): swaps the one-time code
 * for a session. The sign-in pages' guard then goes home.
 */
export function GoogleCallbackPage() {
  const { hash, pathname } = useLocation();
  const navigate = useNavigate();
  const exchange = useGoogleExchange();
  const { startSession } = useSessionActions();
  // Read once; the effect then wipes them from the address bar and history.
  const [code] = useState(() => new URLSearchParams(hash.slice(1)).get('code'));
  const [failure, setFailure] = useState(null);
  const started = useRef(false);

  useEffect(() => {
    // Once only: the code works once, and React runs effects twice in development.
    if (started.current) return;
    started.current = true;
    navigate(pathname, { replace: true });
    if (!code) return;
    exchange.mutate(code, {
      onSuccess: (data) => startSession(data),
      onError: (cause) => setFailure(isApiError(cause) ? (cause.fieldErrors.code?.[0] ?? errorMessage(cause)) : errorMessage(cause)),
    });
  }, [exchange, startSession, code, pathname, navigate]);

  const error = code ? failure : EXPIRED;
  if (error) {
    return (
      <AuthCard title="We couldn’t sign you in" footer={<Link to={SIGN_IN_PATHS.signIn}>Back to sign in</Link>}>
        <p className="text-ui text-ink-muted">{error}</p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Signing you in" align="center">
      <Spinner label="Signing you in with Google" />
    </AuthCard>
  );
}
