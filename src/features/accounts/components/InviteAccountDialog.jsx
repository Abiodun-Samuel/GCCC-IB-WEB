import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { GENDERS, useSession } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { RadioField, SelectField, TextField } from '@/components/ui/FormControls/FormControls';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { NameFields } from '@/components/ui/NameFields/NameFields';
import { useToast } from '@/components/ui/Toast/Toast';
import { applyServerErrors } from '@/lib/forms/forms';
import { countryName, formatPhone } from '@/lib/format/phone';
import { useInviteAccount } from '../api/useAccounts';
import { accountFieldsBody, accountFieldsSchema, roleOptionsFor } from '../utils/fields';

const FIELDS = ['first_name', 'last_name', 'email', 'phone', 'gender', 'role'];
const DEFAULTS = { first_name: '', last_name: '', email: '', phone: '', gender: '', role: 'worker' };

/** A member's details to start from (phase O): the API keeps one record when the name and email match. */
const fromPerson = (person, countryCode) => ({
  ...DEFAULTS,
  first_name: person.first_name ?? '',
  last_name: person.last_name ?? '',
  email: person.email ?? '',
  phone: person.phone ? formatPhone(person.phone, countryCode) : '',
  gender: person.gender ?? '',
});

/**
 * Adds an account and emails it a link to set a password (admin). Units come
 * later, on the Units pages (ADR 0022). Started from a member who doesn't
 * sign in yet (`person`, phase O), it's filled in with their details, and the
 * account becomes theirs.
 * @param {{ countryCode: string, isOpen: boolean, onOpenChange: (open: boolean) => void, person?: object }} props
 */
export function InviteAccountDialog({ countryCode, isOpen, onOpenChange, person }) {
  const { me } = useSession();
  const toast = useToast();
  const invite = useInviteAccount();
  const [schema] = useState(() => z.object(accountFieldsSchema(countryCode)));
  const [formError, setFormError] = useState(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: person ? fromPerson(person, countryCode) : DEFAULTS });

  const close = () => {
    reset(person ? fromPerson(person, countryCode) : DEFAULTS);
    setFormError(null);
    onOpenChange(false);
  };

  const onSubmit = (values) => {
    setFormError(null);
    invite.mutate(accountFieldsBody(values, countryCode), {
      onSuccess: (account) => {
        toast.success(`Invitation sent to ${account.email}`);
        close();
      },
      onError: (error) => {
        if (!applyServerErrors(error, setError, FIELDS)) setFormError(error);
      },
    });
  };

  return (
    <Modal
      title="Invite someone to sign in"
      isOpen={isOpen}
      onOpenChange={(open) => (open ? onOpenChange(true) : close())}
    >
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <p className="text-ui text-ink-muted">
          We’ll email them a link to set their password. It works for 7 days.
        </p>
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
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={close} disabled={invite.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={invite.isPending}>
            Send invitation
          </Button>
        </div>
      </form>
    </Modal>
  );
}
