import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { z } from 'zod';
import { Button } from '@/components/ui/Button/Button';
import { FormError } from '@/components/ui/FormError/FormError';
import { FormField } from '@/components/ui/FormField/FormField';
import { Input } from '@/components/ui/Input/Input';
import { Link } from '@/components/ui/Link/Link';
import { AuthCard } from '@/components/ui/AuthCard/AuthCard';
import { isApiError } from '@/lib/api/errors';
import { applyServerErrors } from '@/lib/forms/forms';
import { useSessionActions } from '@/app/session';
import { useVerifyCode } from '../api/useVerifyCode';
import { readSignInState, SIGN_IN_PATHS } from '../utils/paths';
import { clearPendingSignIn, getPendingSignIn } from '../utils/pendingSignIn';

const EXPIRED_NOTICE = 'This sign-in has expired. Start again to get a new code.';
const schema = z.object({ code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code from the email.') });

/**
 * Sign-in step 2: the 6-digit code that was emailed. The challenge comes from
 * step 1 in memory (pendingSignIn), so a reload or a typed address goes back
 * to step 1. Once signed in, PublicOnly sends the visitor on to `from` or home.
 */
export function CodeForm() {
  const paths = SIGN_IN_PATHS;
  const location = useLocation();
  const navigate = useNavigate();
  const verify = useVerifyCode();
  const { startSession } = useSessionActions();
  const [formError, setFormError] = useState(null);
  const [pending] = useState(() => getPendingSignIn());
  const challenge = pending?.challenge ?? null;
  const [expiredOnArrival] = useState(
    () => challenge !== null && Date.parse(challenge.expires_at) <= Date.now(),
  );
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { code: '' } });

  const { from } = readSignInState(location.state);
  if (!challenge) return <Navigate to={paths.signIn} replace state={{ from }} />;
  if (expiredOnArrival)
    return <Navigate to={paths.signIn} replace state={{ notice: EXPIRED_NOTICE, from }} />;

  const email = pending.email;

  const onSubmit = ({ code }) => {
    setFormError(null);
    verify.mutate(
      { challengeId: challenge.challenge_id, code },
      {
        onSuccess: (tokenData) => {
          clearPendingSignIn();
          startSession(tokenData);
        },
        onError: (error) => {
          if (isApiError(error) && error.code === 'challenge_expired') {
            clearPendingSignIn();
            navigate(paths.signIn, { replace: true, state: { notice: error.message, from } });
          } else if (isApiError(error) && error.code === 'invalid_code') {
            setError('code', { type: 'server', message: error.message }, { shouldFocus: true });
          } else if (!applyServerErrors(error, setError, ['code'])) {
            setFormError(error);
          }
        },
      },
    );
  };

  return (
    <AuthCard
      title="Check your email"
      description={
        email ? `Enter the 6-digit code we sent to ${email}.` : 'Enter the 6-digit code we emailed you.'
      }
    >
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <FormError error={formError} />
        <FormField label="6-digit code" error={errors.code?.message}>
          {(field) => (
            <Input
              id={field.inputId}
              aria-describedby={field.describedBy}
              invalid={field.invalid}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              className="tracking-[0.3em]"
              {...register('code')}
            />
          )}
        </FormField>
        <Button type="submit" loading={verify.isPending}>
          Continue
        </Button>
      </form>
      <p className="mt-6 text-ui text-ink-muted">
        Didn’t get the email? Check your spam folder, or start again for a new code.
      </p>
      <Link to={paths.signIn} state={{ from }} className="mt-2 inline-block text-ui">
        Start again
      </Link>
    </AuthCard>
  );
}
