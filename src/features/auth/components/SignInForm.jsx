import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import { Button } from '@/components/ui/Button/Button';
import { FormError } from '@/components/ui/FormError/FormError';
import { FormField } from '@/components/ui/FormField/FormField';
import { Input } from '@/components/ui/Input/Input';
import { Link } from '@/components/ui/Link/Link';
import { PasswordInput } from '@/components/ui/PasswordInput/PasswordInput';
import { applyServerErrors } from '@/lib/forms/forms';
import { emailField, requiredText } from '@/lib/forms/schemas';
import { useSessionActions } from '@/app/session';
import { useSignIn } from '../api/useSignIn';
import { SIGN_IN_PATHS } from '../utils/paths';
import { holdPendingSignIn } from '../utils/pendingSignIn';
import { GoogleButton } from './GoogleButton';

const schema = z.object({ email: emailField(), password: requiredText('Enter your password.') });
const FIELDS = ['email', 'password'];

/**
 * Email and password (phase A: no church to choose). Goes on to the code
 * step when the API emails a code, or starts the session when it signs in
 * directly (PublicOnly then sends the visitor on to `from` or home).
 * @param {{ from?: string }} props
 */
export function SignInForm({ from }) {
  const navigate = useNavigate();
  const signIn = useSignIn();
  const { startSession } = useSessionActions();
  const [formError, setFormError] = useState(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });

  const onSubmit = (values) => {
    setFormError(null);
    signIn.mutate(values, {
      onSuccess: (result) => {
        if (result.kind === 'token') {
          startSession(result.token);
          return;
        }
        // The challenge and email stay in memory, not in history (pendingSignIn.js).
        holdPendingSignIn({ challenge: result.challenge, email: values.email });
        navigate(SIGN_IN_PATHS.code, { state: { from } });
      },
      onError: (error) => {
        if (!applyServerErrors(error, setError, FIELDS)) setFormError(error);
      },
    });
  };

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
      <FormError error={formError} />
      <FormField label="Email" error={errors.email?.message}>
        {(field) => (
          <Input
            id={field.inputId}
            aria-describedby={field.describedBy}
            invalid={field.invalid}
            type="email"
            autoComplete="username"
            {...register('email')}
          />
        )}
      </FormField>
      <FormField label="Password" hint="First time? Use your phone number." error={errors.password?.message}>
        {(field) => (
          <PasswordInput
            id={field.inputId}
            aria-describedby={field.describedBy}
            invalid={field.invalid}
            autoComplete="current-password"
            {...register('password')}
          />
        )}
      </FormField>
      <Button type="submit" loading={signIn.isPending}>
        Sign in
      </Button>
      <GoogleButton />
      <Link to="/forgot-password" className="self-start">
        Forgot your password?
      </Link>
    </form>
  );
}
