import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert } from '@/components/ui/Alert/Alert';
import { Button } from '@/components/ui/Button/Button';
import { FormError } from '@/components/ui/FormError/FormError';
import { FormField } from '@/components/ui/FormField/FormField';
import { Input } from '@/components/ui/Input/Input';
import { Link } from '@/components/ui/Link/Link';
import { AuthCard } from '@/components/ui/AuthCard/AuthCard';
import { applyServerErrors } from '@/lib/forms/forms';
import { emailField } from '@/lib/forms/schemas';
import { useForgotPassword } from '../api/usePasswords';

// The same words whatever the API found, so the page never reveals whether an account exists;
// the email says what applies (round C2, spec 18.9).
const sentTo = (email) =>
  `We’ve sent an email to ${email} with what to do next. It can take a few minutes to arrive, so check your spam folder too.`;
const FIELDS = ['email'];
const schema = z.object({ email: emailField() });

/** The email to send what to do next to (phase A: no church to choose). */
function ForgotPasswordForm({ onSent }) {
  const forgotPassword = useForgotPassword();
  const [formError, setFormError] = useState(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { email: '' } });

  const onSubmit = (values) => {
    setFormError(null);
    forgotPassword.mutate(values, {
      onSuccess: () => onSent(values.email.trim()),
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
            autoComplete="email"
            {...register('email')}
          />
        )}
      </FormField>
      <Button type="submit" loading={forgotPassword.isPending}>
        Email me
      </Button>
    </form>
  );
}

/** "Forgot password": asks for an email, then says one is on its way. */
export function ForgotPasswordPage() {
  const [sentEmail, setSentEmail] = useState(null);

  return (
    <AuthCard
      title="Forgot your password?"
      description={sentEmail ? undefined : 'Enter your email and we’ll email you what to do next.'}
    >
      {sentEmail ? <Alert variant="success">{sentTo(sentEmail)}</Alert> : <ForgotPasswordForm onSent={setSentEmail} />}
      <Link to="/sign-in" className="mt-6 inline-block">
        Back to sign in
      </Link>
    </AuthCard>
  );
}
