import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '@/components/ui/Button/Button';
import { RadioField } from '@/components/ui/FormControls/RadioField';
import { SelectField } from '@/components/ui/FormControls/SelectField';
import { TextField } from '@/components/ui/FormControls/TextFields';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { SecretField } from '@/components/ui/PasswordInput/SecretField';
import { useToast } from '@/components/ui/Toast/Toast';
import { applyServerErrors } from '@/lib/forms/forms';
import { useChangeEmailConnection } from '../api/useEmailSettings';
import {
  CONNECTION_FIELDS,
  PORT_OPTIONS,
  SERVICE_OPTIONS,
  connectionBody,
  connectionSchema,
  connectionValues,
} from '../utils/connection';

const KEEP = 'Leave it empty to keep the one in use.';

/**
 * Changes what the church's email goes through and its sender's address (ADR
 * 0059; super admins). A test email goes to them with the new details, and
 * nothing is saved unless it's accepted; a refusal keeps what was typed.
 * Mount it only while it's open.
 * @param {{ settings: object, onClose: () => void }} props `settings` is GET /email-settings' data
 */
export function EmailConnectionDialog({ settings, onClose }) {
  const toast = useToast();
  const change = useChangeEmailConnection();
  const [formError, setFormError] = useState(null);
  const { connection } = settings;
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(connectionSchema(connection)), defaultValues: connectionValues(settings) });
  const service = useWatch({ control, name: 'service' });

  const submit = (form) => {
    setFormError(null);
    change.mutate(connectionBody(form), {
      onSuccess: () => {
        toast.success('Saved. The test email was accepted, so the church’s email goes this way now.');
        onClose();
      },
      onError: (error) => {
        if (!applyServerErrors(error, setError, CONNECTION_FIELDS)) setFormError(error);
      },
    });
  };

  const text = (name) => ({ error: errors[name]?.message, registration: register(name), autoComplete: 'off' });

  return (
    <Modal title="Change what email goes through" isOpen onOpenChange={(open) => !open && !change.isPending && onClose()}>
      <form noValidate onSubmit={handleSubmit(submit)} className="flex flex-col gap-5">
        <FormError error={formError} />
        <p className="text-ui text-ink-muted">
          A test email goes to you with these details first. If it isn’t accepted, nothing changes.
        </p>
        <RadioField control={control} name="service" label="Send through" options={SERVICE_OPTIONS} />
        <TextField
          label="Sender’s address"
          type="email"
          hint="The address emails come from. Its domain must be allowed to send through this service."
          {...text('sender_address')}
        />
        {service === 'smtp' ? (
          <>
            <TextField label="Mail server" placeholder="smtp.example.com" {...text('smtp_host')} />
            <SelectField control={control} name="smtp_port" label="Port" options={PORT_OPTIONS} />
            <TextField label="Username" {...text('smtp_username')} />
            <SecretField
              label="Password"
              noun="password"
              hint={connection.has_smtp_password ? KEEP : undefined}
              error={errors.smtp_password?.message}
              registration={register('smtp_password')}
            />
          </>
        ) : (
          <>
            <TextField
              label="API address"
              type="url"
              placeholder="https://cpaas.zoho.com/v1.1/email"
              hint="In ZeptoMail, open the Agent, then SMTP/API, then API."
              {...text('zeptomail_url')}
            />
            <SecretField
              label="Key"
              noun="key"
              hint={connection.has_zeptomail_key ? KEEP : 'The Agent’s Send Mail token, on the same page.'}
              error={errors.zeptomail_key?.message}
              registration={register('zeptomail_key')}
            />
          </>
        )}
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
