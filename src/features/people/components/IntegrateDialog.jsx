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
import { useIntegratePerson } from '../api/usePeople';

const schema = z.object({
  reason: z.string().trim().min(1, 'Say why they’re a member now.').max(2000, 'Use 2,000 characters or fewer.'),
});

/**
 * Makes a first timer a member by hand (phase C, spec 8): a leader or an
 * admin, with a reason, for someone who clearly belongs though their visits
 * weren't all recorded. Their follow-up continues for 8 weeks as a new member.
 * @param {{ person: { id: string, name: string }, onClose: () => void }} props
 */
export function IntegrateDialog({ person, onClose }) {
  const toast = useToast();
  const integrate = useIntegratePerson(person.id);
  const [formError, setFormError] = useState(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { reason: '' } });

  const onSubmit = ({ reason }) => {
    setFormError(null);
    integrate.mutate(
      { reason },
      {
        onSuccess: () => {
          toast.success(`${person.name} is now a member.`);
          onClose();
        },
        onError: (error) => {
          if (!applyServerErrors(error, setError, ['reason'])) setFormError(error);
        },
      },
    );
  };

  return (
    <Modal title={`Make ${person.name} a member`} isOpen onOpenChange={(open) => !open && onClose()}>
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <p className="text-ui text-ink-muted">
          They become a member now. Whoever follows them up keeps them for their first 8 weeks, and the member welcome
          goes to them by email if they can be emailed.
        </p>
        <FormError error={formError} />
        <TextAreaField
          label="Reason"
          rows={3}
          placeholder="For example, she comes every Sunday but her visits weren’t recorded."
          error={errors.reason?.message}
          registration={register('reason')}
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={integrate.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={integrate.isPending}>
            Make a member
          </Button>
        </div>
      </form>
    </Modal>
  );
}
