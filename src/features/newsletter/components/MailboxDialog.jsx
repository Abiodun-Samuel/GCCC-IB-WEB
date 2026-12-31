import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/Button/Button';
import { NumberStepperField, SelectField, TextField } from '@/components/ui/FormControls/FormControls';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { SecretField } from '@/components/ui/PasswordInput/SecretField';
import { useToast } from '@/components/ui/Toast/Toast';
import { PORT_OPTIONS } from '@/features/email-settings';
import { applyServerErrors } from '@/lib/forms/forms';
import { useChangeNewsletterMailbox } from '../api/useNewsletterMailbox';
import { MAILBOX_FIELDS, MOST_A_DAY, mailboxBody, mailboxSchema, mailboxValues } from '../utils/mailbox';

/**
 * Adds or changes the mailbox newsletters leave from, and its daily limit
 * (ADR 0067; super admins). A test email goes from it to them first, and
 * nothing is saved unless it's accepted; a refusal keeps what was typed.
 * Mount it only while it's open.
 * @param {{ mailbox: object, onClose: () => void }} props `mailbox` is GET /newsletter-mailbox's data
 */
export function MailboxDialog({ mailbox, onClose }) {
  const toast = useToast();
  const change = useChangeNewsletterMailbox();
  const [formError, setFormError] = useState(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(mailboxSchema(mailbox)), defaultValues: mailboxValues(mailbox) });

  const submit = (form) => {
    setFormError(null);
    change.mutate(mailboxBody(form), {
      onSuccess: () => {
        toast.success('Saved. The test email was accepted, so newsletters go from this mailbox now.');
        onClose();
      },
      onError: (error) => {
        if (!applyServerErrors(error, setError, MAILBOX_FIELDS)) setFormError(error);
      },
    });
  };

  const text = (name) => ({ error: errors[name]?.message, registration: register(name), autoComplete: 'off' });

  return (
    <Modal title="The newsletter’s mailbox" isOpen onOpenChange={(open) => !open && !change.isPending && onClose()}>
      <form noValidate onSubmit={handleSubmit(submit)} className="flex flex-col gap-5">
        <FormError error={formError} />
        <p className="text-ui text-ink-muted">
          Create a mailbox with your web host first, just for newsletters. A test email goes to you from it before anything is saved.
        </p>
        <TextField label="Email address" type="email" placeholder="newsletter@gcccibadan.com" {...text('address')} />
        <SecretField
          label="Password"
          noun="password"
          hint={mailbox.has_password ? 'Leave it empty to keep the one in use.' : 'The one you chose when you created the mailbox.'}
          error={errors.password?.message}
          registration={register('password')}
        />
        <TextField label="Mail server" hint="Hostinger’s is filled in for you." {...text('host')} />
        <SelectField control={control} name="port" label="Port" options={PORT_OPTIONS} />
        <NumberStepperField
          control={control}
          name="daily_limit"
          label="Most emails in 24 hours"
          minValue={1}
          maxValue={MOST_A_DAY}
          hint="Stay under what your web host allows this mailbox, or it may be blocked. The rest go the next day."
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={change.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={change.isPending}>
            Test and save
          </Button>
        </div>
      </form>
    </Modal>
  );
}
