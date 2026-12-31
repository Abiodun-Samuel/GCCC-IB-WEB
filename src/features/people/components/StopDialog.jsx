import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button/Button';
import { DateField, TextAreaField } from '@/components/ui/FormControls/FormControls';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { useToast } from '@/components/ui/Toast/Toast';
import { addDays, todayIn } from '@/lib/format/format';
import { applyServerErrors } from '@/lib/forms/forms';
import { useStopFollowUp } from '../api/usePeople';
import { lastBookingDay } from '../utils/bookings';
import { requiredNoteField } from '../utils/note';
import { stopConsequences } from '../utils/statuses';

const schema = z.object({ note: requiredNoteField, back_around_on: z.string() });

/**
 * Stops someone's follow-up with one of the church's stop reasons and a
 * note (phases C and M, spec 8), saying what the reason means and what it
 * does; a reason with a day back around (travelling) asks for it too. They
 * stay assigned, leave the open list and every reminder, and their bookings
 * are cancelled.
 * @param {{ person: object, reason: import('../utils/statuses').StopReason, timeZone: string, onClose: () => void }} props
 */
export function StopDialog({ person, reason, timeZone, onClose }) {
  const toast = useToast();
  const stop = useStopFollowUp(person.id);
  const [formError, setFormError] = useState(null);
  const { key: status, label, description, rules } = reason;
  const travelling = rules.back_around;
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { note: '', back_around_on: '' } });

  const onSubmit = ({ note, back_around_on: backAroundOn }) => {
    setFormError(null);
    const body = { status, note: note.trim() };
    if (travelling && backAroundOn) body.back_around_on = backAroundOn;
    stop.mutate(body, {
      onSuccess: () => {
        toast.success(`Marked “${label}”.`);
        onClose();
      },
      onError: (error) => {
        if (!applyServerErrors(error, setError, ['note', 'back_around_on'])) setFormError(error);
      },
    });
  };

  return (
    <Modal title={label} isOpen onOpenChange={(open) => !open && onClose()}>
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <p className="text-ui text-ink-muted">
          {[description, stopConsequences(rules), 'Any calls or visits booked for them are cancelled.'].filter(Boolean).join(' ')}
        </p>
        <FormError error={formError} />
        <TextAreaField label="Note" rows={3} error={errors.note?.message} registration={register('note')} />
        {travelling && (
          <DateField
            control={control}
            name="back_around_on"
            label="Back around on"
            optional
            minValue={addDays(todayIn(timeZone), 1)}
            maxValue={lastBookingDay(timeZone)}
          />
        )}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={stop.isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant={rules.declined ? 'danger' : 'primary'}
            loading={stop.isPending}
          >
            {`Mark “${label}”`}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
