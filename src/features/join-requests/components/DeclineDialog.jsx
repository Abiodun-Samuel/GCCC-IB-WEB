import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/Button/Button';
import { TextAreaField } from '@/components/ui/FormControls/FormControls';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { useToast } from '@/components/ui/Toast/Toast';
import { applyServerErrors } from '@/lib/forms/forms';
import { useRejectJoinRequest } from '../api/useJoinRequests';

/** The API's limit on a reason. */
const REASON_MAX = 500;

/**
 * Declines someone who asked to join (owner, 2026-12-03; ADR 0019): their
 * pending account is deleted and they're emailed, with the reason when one
 * is given, in the leader's own words.
 * @param {{ person: { id: string, name: string }, onClose: () => void }} props
 */
export function DeclineDialog({ person, onClose }) {
  const toast = useToast();
  const reject = useRejectJoinRequest();
  const [formError, setFormError] = useState(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ defaultValues: { reason: '' } });

  const onSubmit = ({ reason }) => {
    setFormError(null);
    reject.mutate(
      { id: person.id, reason: reason.trim() || null },
      {
        onSuccess: () => {
          toast.success(`${person.name}’s request was declined. We’ve emailed them.`);
          onClose();
        },
        onError: (error) => {
          if (!applyServerErrors(error, setError, ['reason'])) setFormError(error);
        },
      },
    );
  };

  return (
    <Modal
      title={`Decline ${person.name}?`}
      isOpen
      onOpenChange={(open) => !open && !reject.isPending && onClose()}
      role="alertdialog"
    >
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <p className="text-ui text-ink-muted">
          Their request will be deleted, and we’ll email them to say so. They can ask again with your join
          link.
        </p>
        <FormError error={formError} />
        <TextAreaField
          label="Reason"
          optional
          hint="It goes in the email to them, in your words."
          error={errors.reason?.message}
          maxLength={REASON_MAX}
          registration={register('reason')}
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={reject.isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" loading={reject.isPending}>
            Decline
          </Button>
        </div>
      </form>
    </Modal>
  );
}
