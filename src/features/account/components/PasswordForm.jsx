import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useSessionActions } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { FormError } from '@/components/ui/FormError/FormError';
import { FormField } from '@/components/ui/FormField/FormField';
import { PasswordInput } from '@/components/ui/PasswordInput/PasswordInput';
import { applyServerErrors } from '@/lib/forms/forms';
import { passwordFields, passwordsMatch, requiredText } from '@/lib/forms/schemas';
import { useChangePassword } from '../api/useAccount';

const FIELDS = ['current_password', 'password', 'password_confirmation'];

/** What the first field asks for: the current password, or (choosing one, phase B) the phone they signed in with. */
const CURRENT_PASSWORD = { label: 'Current password', missing: 'Enter your current password.' };

const schemaFor = (current) =>
  z.object({ current_password: requiredText(current.missing), ...passwordFields }).refine(...passwordsMatch);

const passwordInputs = (current) => [
  { name: 'current_password', label: current.label, hint: current.hint, autoComplete: 'current-password' },
  { name: 'password', label: 'New password', autoComplete: 'new-password', hint: 'At least 12 characters.' },
  { name: 'password_confirmation', label: 'Type it again', autoComplete: 'new-password' },
];

/**
 * Changes your password. The API signs the account out everywhere, so this
 * device ends its session too and sign-in says "Password changed". Choosing
 * a first password (phase B) asks for the phone number instead of the
 * current password (`current`) and saves with `submitLabel`.
 * @param {{ current?: { label: string, hint?: string, missing: string }, submitLabel?: string }} props
 */
export function PasswordForm({ current = CURRENT_PASSWORD, submitLabel = 'Change password' }) {
  const changePassword = useChangePassword();
  const { endSession } = useSessionActions();
  const [formError, setFormError] = useState(null);
  const [schema] = useState(() => schemaFor(current));
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { current_password: '', password: '', password_confirmation: '' },
  });

  const onSubmit = (values) => {
    setFormError(null);
    changePassword.mutate(values, {
      onSuccess: () => endSession('password-changed'),
      onError: (error) => {
        if (!applyServerErrors(error, setError, FIELDS)) setFormError(error);
      },
    });
  };

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
      <FormError error={formError} />
      {passwordInputs(current).map(({ name, label, autoComplete, hint }) => (
        <FormField key={name} label={label} hint={hint} error={errors[name]?.message}>
          {(field) => (
            <PasswordInput
              id={field.inputId}
              aria-describedby={field.describedBy}
              invalid={field.invalid}
              autoComplete={autoComplete}
              {...register(name)}
            />
          )}
        </FormField>
      ))}
      <Button type="submit" loading={changePassword.isPending} className="self-start">
        {submitLabel}
      </Button>
    </form>
  );
}
