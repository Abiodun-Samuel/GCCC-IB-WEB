import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button/Button';
import { TextAreaField, TextField } from '@/components/ui/FormControls/TextFields';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { useToast } from '@/components/ui/Toast/Toast';
import { applyServerErrors } from '@/lib/forms/forms';
import { useSaveStopReason } from '../api/useStatusSettings';
import { ruleWords } from '../utils/looks';

// The API's limits (SaveStopReasonRequest).
const LABEL_MAX = 40;
const DESCRIPTION_MAX = 200;
const FIELDS = ['label', 'description'];

const schema = z.object({
  label: z.string().trim().min(1, 'Give the reason a name.').max(LABEL_MAX, `Use ${LABEL_MAX} characters or fewer.`),
  description: z.string().trim().max(DESCRIPTION_MAX, `Use ${DESCRIPTION_MAX} characters or fewer.`),
});

/**
 * Adds one of the church's own stop reasons, or changes a reason's words
 * (phase M). A built-in reason's rules stay the app's, and the dialog says
 * what they are; the church's own reasons tell the Follow-up leaders. Mount
 * it only while it's open.
 * @param {{ reason?: { id: string, label: string, description: string | null, builtin: boolean, rules: object }, onClose: () => void }} props
 */
export function ReasonDialog({ reason, onClose }) {
  const toast = useToast();
  const save = useSaveStopReason();
  const [formError, setFormError] = useState(null);
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { label: reason?.label ?? '', description: reason?.description ?? '' },
  });
  const { register, formState } = form;

  const onSubmit = ({ label, description }) => {
    setFormError(null);
    save.mutate(
      { id: reason?.id, body: { label, description: description || null } },
      {
        onSuccess: () => {
          toast.success(reason ? 'Reason saved' : 'Reason added');
          onClose();
        },
        onError: (error) => {
          if (!applyServerErrors(error, form.setError, FIELDS)) setFormError(error);
        },
      },
    );
  };

  return (
    <Modal title={reason ? `Edit ${reason.label}` : 'Add a stop reason'} isOpen onOpenChange={(open) => !open && onClose()}>
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <p className="text-ui text-ink-muted">
          {reason?.builtin
            ? `Built in: its rules stay the app’s. ${ruleWords(reason.rules).join('. ')}.`
            : 'Stopping someone’s follow-up with it tells the Follow-up leaders, with the note given.'}
        </p>
        <FormError error={formError} />
        <TextField label="Name" maxLength={LABEL_MAX} error={formState.errors.label?.message} registration={register('label')} />
        <TextAreaField
          label="What it means"
          optional
          rows={3}
          maxLength={DESCRIPTION_MAX}
          hint="Shown to whoever stops someone’s follow-up with it."
          error={formState.errors.description?.message}
          registration={register('description')}
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={save.isPending}>
            {reason ? 'Save' : 'Add reason'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
