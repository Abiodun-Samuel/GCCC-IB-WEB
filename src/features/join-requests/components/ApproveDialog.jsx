import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSession } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { SelectField } from '@/components/ui/FormControls/FormControls';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { useToast } from '@/components/ui/Toast/Toast';
import { roleOptionsFor } from '@/features/accounts';
import { applyServerErrors } from '@/lib/forms/forms';
import { useApproveJoinRequest } from '../api/useJoinRequests';

/**
 * Approves someone who asked to join (the admin's, ADR 0022): their role,
 * Member unless the admin picks otherwise. Units come later, from the units'
 * leaders and the admin.
 * @param {{ person: { id: string, name: string }, onClose: () => void }} props
 */
export function ApproveDialog({ person, onClose }) {
  const { me } = useSession();
  const toast = useToast();
  const approve = useApproveJoinRequest();
  const [formError, setFormError] = useState(null);
  const { control, handleSubmit, setError } = useForm({ defaultValues: { role: 'worker' } });

  const onSubmit = ({ role }) => {
    setFormError(null);
    approve.mutate(
      { id: person.id, role },
      {
        onSuccess: () => {
          toast.success(`${person.name} approved. We’ve emailed them.`);
          onClose();
        },
        onError: (error) => {
          if (!applyServerErrors(error, setError, ['role'])) setFormError(error);
        },
      },
    );
  };

  return (
    <Modal title={`Approve ${person.name}`} isOpen onOpenChange={(open) => !open && onClose()}>
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <FormError error={formError} />
        <SelectField control={control} name="role" label="Role" options={roleOptionsFor(me)} />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={approve.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={approve.isPending}>
            Approve
          </Button>
        </div>
      </form>
    </Modal>
  );
}
