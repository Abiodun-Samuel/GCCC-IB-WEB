import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button/Button';
import { CheckboxField, TextField } from '@/components/ui/FormControls/FormControls';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { useToast } from '@/components/ui/Toast/Toast';
import { applyServerErrors } from '@/lib/forms/forms';
import { useResumeFollowUp } from '../api/usePeople';
import { noteField, noteOrNull } from '../utils/note';

const consentGiven = z
  .boolean()
  .refine((value) => value === true, 'Confirm they agreed to be contacted again.');

/**
 * Resumes someone's follow-up (phase C): a leader, or whoever follows them
 * up. Someone who declined follow-up needs the tick "They agreed to be
 * contacted again", which is recorded as fresh consent.
 * @param {{ person: object, onClose: () => void }} props
 */
export function ResumeDialog({ person, onClose }) {
  const toast = useToast();
  const resume = useResumeFollowUp(person.id);
  const needsConsent = person.stop_status === 'declined_follow_up';
  const [schema] = useState(() =>
    z.object({ note: noteField, ...(needsConsent && { consent: consentGiven }) }),
  );
  const [formError, setFormError] = useState(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { note: '', ...(needsConsent && { consent: false }) },
  });

  const onSubmit = ({ consent, note }) => {
    setFormError(null);
    resume.mutate(needsConsent ? { consent, note: noteOrNull(note) } : { note: noteOrNull(note) }, {
      onSuccess: () => {
        toast.success('Follow-up resumed.');
        onClose();
      },
      onError: (error) => {
        if (!applyServerErrors(error, setError, ['consent', 'note'])) setFormError(error);
      },
    });
  };

  return (
    <Modal title={`Resume follow-up for ${person.name}?`} isOpen onOpenChange={(open) => !open && onClose()}>
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <p className="text-ui text-ink-muted">
          {needsConsent
            ? 'They declined follow-up. Resume it only if they’ve agreed to be contacted again.'
            : 'They go back on the open list. If whoever had them can’t have people any more, they come to you.'}
        </p>
        <FormError error={formError} />
        {needsConsent && (
          <CheckboxField control={control} name="consent" label="They agreed to be contacted again" />
        )}
        <TextField label="Note (optional)" error={errors.note?.message} registration={register('note')} />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={resume.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={resume.isPending}>
            Resume follow-up
          </Button>
        </div>
      </form>
    </Modal>
  );
}
