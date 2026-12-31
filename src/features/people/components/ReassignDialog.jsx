import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button/Button';
import { SelectField, TextField } from '@/components/ui/FormControls/FormControls';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { useToast } from '@/components/ui/Toast/Toast';
import { applyServerErrors } from '@/lib/forms/forms';
import { useAssignees, useReassignPerson } from '../api/usePeople';
import { noteField, noteOrNull } from '../utils/note';

const schema = z.object({ user_id: z.string().min(1, 'Choose someone.'), note: noteField });

/**
 * A leader gives a person to someone else (anyone active in the Follow-up unit
 * but the one who has them now), with an optional note.
 * @param {{ person: object, onClose: () => void }} props
 */
export function ReassignDialog({ person, onClose }) {
  const toast = useToast();
  const assignees = useAssignees();
  const reassign = useReassignPerson(person.id);
  const [formError, setFormError] = useState(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { user_id: '', note: '' } });

  const options = (assignees.data ?? [])
    .filter((account) => account.id !== person.assigned_to?.id)
    .map((account) => ({ value: account.id, label: account.name }));

  const onSubmit = ({ user_id: userId, note }) => {
    setFormError(null);
    reassign.mutate(
      { user_id: userId, note: noteOrNull(note) },
      {
        onSuccess: (saved) => {
          toast.success(`Reassigned to ${saved.assigned_to?.name ?? 'them'}.`);
          onClose();
        },
        onError: (error) => {
          if (!applyServerErrors(error, setError, ['user_id', 'note'])) setFormError(error);
        },
      },
    );
  };

  return (
    <Modal title={`Reassign ${person.name}`} isOpen onOpenChange={(open) => !open && onClose()}>
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <FormError error={formError} />
        <SelectField
          control={control}
          name="user_id"
          label="Assign to"
          options={options}
          isDisabled={assignees.isPending}
        />
        <TextField label="Note (optional)" error={errors.note?.message} registration={register('note')} />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={reassign.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={reassign.isPending}>
            Reassign
          </Button>
        </div>
      </form>
    </Modal>
  );
}
