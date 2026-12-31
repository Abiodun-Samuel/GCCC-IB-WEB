import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate, useParams } from 'react-router';
import { Button } from '@/components/ui/Button/Button';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { FormError } from '@/components/ui/FormError/FormError';
import { FormField } from '@/components/ui/FormField/FormField';
import { Link } from '@/components/ui/Link/Link';
import { AuthCard } from '@/components/ui/AuthCard/AuthCard';
import { PasswordInput } from '@/components/ui/PasswordInput/PasswordInput';
import { FormSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { isApiError } from '@/lib/api/errors';
import { applyServerErrors } from '@/lib/forms/forms';
import { passwordSchema } from '@/lib/forms/schemas';
import { usePasswordLink, useSetPassword } from '../api/usePasswords';
import { couldNotLoad } from '@/lib/api/queries';

const SAVED = 'Password saved. Sign in with your new password.';
const FIELDS = ['password', 'password_confirmation'];

function ExpiredLink() {
  return (
    <AuthCard title="This link has expired or was already used">
      <p className="text-ui text-ink-muted">
        Each link works once, for a limited time. Ask for a new one and we’ll email it to you.
      </p>
      <Link to="/forgot-password" variant="button" className="mt-6">
        Get a new link
      </Link>
    </AuthCard>
  );
}

function SetPasswordForm({ token, onLinkUsedUp }) {
  const navigate = useNavigate();
  const setPassword = useSetPassword();
  const [formError, setFormError] = useState(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: '', password_confirmation: '' },
  });

  const onSubmit = (values) => {
    setFormError(null);
    setPassword.mutate(
      { token, ...values },
      {
        onSuccess: () => {
          navigate('/sign-in', { replace: true, state: { notice: SAVED } });
        },
        onError: (error) => {
          if (isApiError(error) && error.code === 'invalid_link') onLinkUsedUp();
          else if (!applyServerErrors(error, setError, FIELDS)) setFormError(error);
        },
      },
    );
  };

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
      <FormError error={formError} />
      <FormField label="New password" hint="At least 12 characters." error={errors.password?.message}>
        {(field) => (
          <PasswordInput
            id={field.inputId}
            aria-describedby={field.describedBy}
            invalid={field.invalid}
            autoComplete="new-password"
            {...register('password')}
          />
        )}
      </FormField>
      <FormField label="Type it again" error={errors.password_confirmation?.message}>
        {(field) => (
          <PasswordInput
            id={field.inputId}
            aria-describedby={field.describedBy}
            invalid={field.invalid}
            autoComplete="new-password"
            {...register('password_confirmation')}
          />
        )}
      </FormField>
      <Button type="submit" loading={setPassword.isPending}>
        Save password
      </Button>
    </form>
  );
}

/**
 * Sets a password from an emailed link: an invite (…/set-password/:token) or
 * a reset (…/reset-password/:token). The link is checked before the form shows.
 */
export function SetPasswordPage() {
  const { token } = useParams();
  const { pathname } = useLocation();
  const link = usePasswordLink(token);
  const [linkUsedUp, setLinkUsedUp] = useState(false);

  if (linkUsedUp || (isApiError(link.error) && link.error.status === 404)) return <ExpiredLink />;

  const isReset = link.data ? link.data.purpose === 'reset' : pathname.includes('/reset-password');
  const where = link.data?.church ? ` at ${link.data.church.name}` : '';
  const description = link.data
    ? `${isReset ? 'Choose a new password' : 'Set a password'} for ${link.data.account.email}${where}.`
    : undefined;

  return (
    <AuthCard title={isReset ? 'Choose a new password' : 'Set your password'} description={description}>
      {link.isPending && <FormSkeleton fields={2} />}
      {couldNotLoad(link) && <ErrorState error={link.error} onRetry={() => link.refetch()} />}
      {link.data && (
        <SetPasswordForm token={token} onLinkUsedUp={() => setLinkUsedUp(true)} />
      )}
    </AuthCard>
  );
}
