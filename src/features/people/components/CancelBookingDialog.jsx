import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button/Button';
import { TextField } from '@/components/ui/FormControls/FormControls';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { useToast } from '@/components/ui/Toast/Toast';
import { formatShortDateTime } from '@/lib/format/format';
import { applyServerErrors } from '@/lib/forms/forms';
import { useCancelBooking } from '../api/useActivities';
import { bookingKindWord, namesOf } from '../utils/bookings';

const MAX_REASON = 500;
const schema = z.object({
  reason: z.string().trim().min(1, 'Say why it’s cancelled.').max(MAX_REASON, 'Use 500 characters or fewer.'),
});

/**
 * Cancels a booking, with a reason that goes on the timeline (round 3A). A
 * small form rather than ConfirmDialog, which has no fields or field errors.
 * @param {{ booking: { id: string, kind: string, due_at: string, users: { name: string }[] }, personId: string, timeZone: string, onClose: () => void }} props
 */
export function CancelBookingDialog({ booking, personId, timeZone, onClose }) {
  const toast = useToast();
  const cancel = useCancelBooking(personId);
  const [formError, setFormError] = useState(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { reason: '' } });
  const kind = bookingKindWord(booking.kind);
  const whom = booking.users.length > 0 ? ` with ${namesOf(booking.users)}` : '';

  const onSubmit = ({ reason }) => {
    setFormError(null);
    cancel.mutate(
      { id: booking.id, reason: reason.trim() },
      {
        onSuccess: () => {
          toast.success('Cancelled.');
          onClose();
        },
        onError: (error) => {
          if (!applyServerErrors(error, setError, ['reason'])) setFormError(error);
        },
      },
    );
  };

  return (
    <Modal title={`Cancel the ${kind}?`} isOpen onOpenChange={(open) => !open && onClose()}>
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <p className="text-ui text-ink-muted">
          {`It’s booked for ${formatShortDateTime(booking.due_at, timeZone)}${whom}.`}
        </p>
        <FormError error={formError} />
        <TextField
          label="Why"
          hint="It goes on their timeline."
          error={errors.reason?.message}
          registration={register('reason')}
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={cancel.isPending}>
            Keep it
          </Button>
          <Button type="submit" variant="danger" loading={cancel.isPending}>
            {`Cancel the ${kind}`}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
