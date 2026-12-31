import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '@/components/ui/Button/Button';
import { CheckboxField, TextField } from '@/components/ui/FormControls/FormControls';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { useToast } from '@/components/ui/Toast/Toast';
import { applyServerErrors } from '@/lib/forms/forms';
import { useChangeSubscriber } from '../api/useSubscribers';
import { SUBSCRIBER_FIELDS, isNewAddress, subscriberBody, subscriberSchema, subscriberValues } from '../utils/subscriber';

/**
 * Puts a subscriber's details right (owner, 2026-12-31, ADR 0069): their
 * first name, and the address of someone subscribed, once an admin says it's
 * the same person's. Anyone else keeps theirs, so an old link can't confirm a
 * new address, and nobody who left is put back. Mount it only while it's open.
 * @param {{ subscriber: object, onClose: () => void }} props
 */
export function EditSubscriberDialog({ subscriber, onClose }) {
  const toast = useToast();
  const change = useChangeSubscriber();
  const [schema] = useState(() => subscriberSchema(subscriber));
  const [formError, setFormError] = useState(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: subscriberValues(subscriber) });
  const email = useWatch({ control, name: 'email' });

  const submit = (form) => {
    setFormError(null);
    change.mutate(
      { id: subscriber.id, ...subscriberBody(form, subscriber) },
      {
        onSuccess: () => {
          toast.success('Details saved.');
          onClose();
        },
        onError: (error) => {
          if (!applyServerErrors(error, setError, SUBSCRIBER_FIELDS)) setFormError(error);
        },
      },
    );
  };

  return (
    <Modal title="Edit subscriber" isOpen onOpenChange={(open) => !open && !change.isPending && onClose()}>
      <form noValidate onSubmit={handleSubmit(submit)} className="flex flex-col gap-5">
        <FormError error={formError} />
        <TextField label="First name" optional autoComplete="off" error={errors.first_name?.message} registration={register('first_name')} />
        {subscriber.status === 'subscribed' ? (
          <>
            <TextField label="Email address" type="email" autoComplete="off" error={errors.email?.message} registration={register('email')} />
            {isNewAddress(email, subscriber) && <CheckboxField control={control} name="same_person" label="This address belongs to the same person" />}
          </>
        ) : (
          <div className="flex flex-col gap-1">
            <p className="text-ui text-ink wrap-anywhere">{subscriber.email}</p>
            <p className="text-caption text-ink-muted">
              Only someone subscribed can have their address changed. If this one is wrong, they can join again on the website.
            </p>
          </div>
        )}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={change.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={change.isPending}>
            Save
          </Button>
        </div>
      </form>
    </Modal>
  );
}
