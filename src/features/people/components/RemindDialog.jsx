import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button/Button';
import { TextAreaField } from '@/components/ui/FormControls/FormControls';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { useToast } from '@/components/ui/Toast/Toast';
import { applyServerErrors } from '@/lib/forms/forms';
import { useRemindFollower } from '../api/usePeople';
import { noteField, noteOrNull } from '../utils/note';

const schema = z.object({ note: noteField });

/**
 * A leader reminds whoever follows someone up (owner, 2026-12-21), with an
 * optional note. The email they get says only the first name and that
 * there's a note; the note is on the person's timeline. One a day.
 * @param {{ person: object, onClose: () => void }} props
 */
export function RemindDialog({ person, onClose }) {
  const toast = useToast();
  const remind = useRemindFollower(person.id);
  const [formError, setFormError] = useState(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { note: '' } });

  const onSubmit = ({ note }) => {
    setFormError(null);
    remind.mutate(
      { note: noteOrNull(note) },
      {
        // Whoever follows them up when it went, which the answer says (they may have changed).
        onSuccess: (saved) => {
          toast.success(`Reminder sent to ${saved.assigned_to?.name ?? 'their follow-up person'}.`);
          onClose();
        },
        onError: (error) => {
          if (!applyServerErrors(error, setError, ['note'])) setFormError(error);
        },
      },
    );
  };

  return (
    <Modal title={`Send a reminder about ${person.first_name}`} isOpen onOpenChange={(open) => !open && onClose()}>
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <p className="text-ui font-medium text-ink">
            To: {person.assigned_to?.name} (follows {person.first_name} up)
          </p>
          <p className="text-ui text-ink-muted">
            They get an email and a notice. The note stays in the app, on {person.first_name}’s page.
          </p>
        </div>
        <FormError error={formError} />
        <TextAreaField
          label="Note"
          optional
          rows={3}
          placeholder="For example, please call her before Sunday."
          error={errors.note?.message}
          registration={register('note')}
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={remind.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={remind.isPending}>
            Send reminder
          </Button>
        </div>
      </form>
    </Modal>
  );
}
