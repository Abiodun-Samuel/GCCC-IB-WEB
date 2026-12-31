import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { GENDERS, useSession } from '@/app/session';
import { Alert } from '@/components/ui/Alert/Alert';
import { Button } from '@/components/ui/Button/Button';
import { RadioField, SelectField, SwitchField, TextField } from '@/components/ui/FormControls/FormControls';
import { FormError } from '@/components/ui/FormError/FormError';
import { NameFields } from '@/components/ui/NameFields/NameFields';
import { useToast } from '@/components/ui/Toast/Toast';
import { applyServerErrors } from '@/lib/forms/forms';
import { countryName, formatPhone } from '@/lib/format/phone';
import { useUpdateAccount } from '../api/useAccounts';
import { accountFieldsBody, accountFieldsSchema, roleOptionsFor } from '../utils/fields';

const FIELDS = ['first_name', 'last_name', 'email', 'phone', 'gender', 'role', 'receives_first_timers'];

const formValues = (account, countryCode) => ({
  first_name: account.first_name ?? '',
  // Empty for an old one-word name: saving then asks for it.
  last_name: account.last_name ?? '',
  email: account.email,
  phone: formatPhone(account.phone, countryCode),
  gender: account.gender,
  role: account.role,
  receives_first_timers: account.receives_first_timers,
});

/**
 * Edits an account (admin). Warns before a change that signs them out (their
 * role) or sends a new invitation (an invited account's email). "Gets new
 * first timers" is only for someone in the Follow-up unit (ADR 0022).
 * @param {{ account: object, countryCode: string }} props
 */
export function AccountForm({ account, countryCode }) {
  const { me } = useSession();
  const toast = useToast();
  const updateAccount = useUpdateAccount(account.id);
  const [schema] = useState(() =>
    z.object({ ...accountFieldsSchema(countryCode), receives_first_timers: z.boolean() }),
  );
  const [formError, setFormError] = useState(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: formValues(account, countryCode) });
  const [role, email] = useWatch({ control, name: ['role', 'email'] });

  const signsOut = role !== account.role;
  const reinvites = account.status === 'invited' && email.trim() !== account.email;

  const onSubmit = (values) => {
    setFormError(null);
    updateAccount.mutate(accountFieldsBody(values, countryCode), {
      onSuccess: (saved) => {
        reset(formValues(saved, countryCode));
        toast.success('Account saved');
      },
      onError: (error) => {
        if (!applyServerErrors(error, setError, FIELDS)) setFormError(error);
      },
    });
  };

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
      <FormError error={formError} />
      <NameFields register={register} errors={errors} />
      <TextField
        label="Email"
        type="email"
        error={errors.email?.message}
        autoComplete="off"
        registration={register('email')}
      />
      <TextField
        label="Phone"
        type="tel"
        inputMode="tel"
        hint={`Optional. A ${countryName(countryCode)} number, or start with + and the country code.`}
        error={errors.phone?.message}
        autoComplete="off"
        registration={register('phone')}
      />
      <RadioField control={control} name="gender" label="Gender" options={GENDERS} />
      <SelectField control={control} name="role" label="Role" options={roleOptionsFor(me)} />
      {account.in_follow_up && (
        <SwitchField control={control} name="receives_first_timers" label="Gets new first timers" />
      )}
      {signsOut && <Alert variant="warning">They’ll be signed out and must sign in again.</Alert>}
      {reinvites && <Alert variant="info">We’ll send a new invitation to the new address.</Alert>}
      <Button type="submit" loading={updateAccount.isPending} className="self-start">
        Save changes
      </Button>
    </form>
  );
}
