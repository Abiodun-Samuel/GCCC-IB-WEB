import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button/Button';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { SecretField } from '@/components/ui/PasswordInput/SecretField';
import { useToast } from '@/components/ui/Toast/Toast';
import { applyServerErrors } from '@/lib/forms/forms';
import { useSetNewsletterReportsKey } from '../api/useNewsletterMailbox';

const schema = z.object({ key: z.string().trim().min(1, 'Enter the key.') });

/**
 * Enters the key that lets the app read the newsletter's own mailbox for
 * newsletters that came back (ADR 0069; super admins), with how to make one
 * (Hostinger's words: hostinger.com/support/how-to-use-agentic-mail-in-hostinger).
 * It's tried before it's saved, and never shown again. Mount it only while it's open.
 * @param {{ address: string, onClose: () => void }} props `address`: the mailbox it must open
 */
export function InboxKeyDialog({ address, onClose }) {
  const toast = useToast();
  const save = useSetNewsletterReportsKey();
  const [formError, setFormError] = useState(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { key: '' } });

  const submit = ({ key }) => {
    setFormError(null);
    save.mutate(key, {
      onSuccess: () => {
        toast.success('Saved. The newsletter’s mailbox is checked every 15 minutes now.');
        onClose();
      },
      onError: (error) => {
        if (!applyServerErrors(error, setError, ['key'])) setFormError(error);
      },
    });
  };

  return (
    <Modal title="Hostinger’s key" isOpen onOpenChange={(open) => !open && !save.isPending && onClose()}>
      <form noValidate onSubmit={handleSubmit(submit)} className="flex flex-col gap-5">
        <FormError error={formError} />
        <ol aria-label="Making the key" className="flex list-decimal flex-col gap-3 pl-5 text-ui text-ink marker:text-ink-muted">
          <li>In Hostinger, open Emails, choose your domain, then Agentic mail, then API.</li>
          <li>
            Choose Create API token and name it. Under Mailbox access choose Selected mailboxes, and tick only{' '}
            <strong className="font-semibold wrap-anywhere">{address}</strong>.
          </li>
          <li>Choose Create token and copy it here. Hostinger shows it once.</li>
        </ol>
        <SecretField
          label="Key"
          noun="key"
          hint="The app only reads with it, but it could also send from the mailbox, so don’t share it."
          error={errors.key?.message}
          registration={register('key')}
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={save.isPending}>
            Check and save
          </Button>
        </div>
      </form>
    </Modal>
  );
}
