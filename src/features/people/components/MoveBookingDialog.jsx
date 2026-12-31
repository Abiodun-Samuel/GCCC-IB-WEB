import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button/Button';
import { TextField } from '@/components/ui/FormControls/FormControls';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { useToast } from '@/components/ui/Toast/Toast';
import { dateAndTimeIn } from '@/lib/format/format';
import { applyServerErrors } from '@/lib/forms/forms';
import { useMoveBooking } from '../api/useActivities';
import { bookingFieldNames, bookingKindWord, checkBooking } from '../utils/bookings';
import { BookingFields } from './BookingFields';

const MAX_REASON = 500;
const schema = z
  .object({
    due_on: z.string(),
    due_time: z.string(),
    user_ids: z.array(z.string()),
    reason: z.string().trim().min(1, 'Say why it’s moving.').max(MAX_REASON, 'Use 500 characters or fewer.'),
  })
  .superRefine((values, context) => checkBooking(values, context, { withKind: false }));

/**
 * Moves a booking to another day or time, or to other people, with a reason
 * that goes on the timeline (round 3A).
 * @param {{ booking: { id: string, kind: string, due_at: string, users: { id: string }[] }, person: { id: string, assigned_to?: { id: string } | null, added_by?: { id: string } | null }, timeZone: string, onClose: () => void }} props
 */
export function MoveBookingDialog({ booking, person, timeZone, onClose }) {
  const toast = useToast();
  const move = useMoveBooking(person.id);
  const [formError, setFormError] = useState(null);
  const { date, time } = dateAndTimeIn(booking.due_at, timeZone);
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      due_on: date,
      due_time: time,
      user_ids: booking.users.map((user) => user.id),
      reason: '',
    },
  });

  const onSubmit = (values) => {
    setFormError(null);
    move.mutate(
      { id: booking.id, ...values, reason: values.reason.trim() },
      {
        onSuccess: () => {
          toast.success('Moved.');
          onClose();
        },
        onError: (error) => {
          const fields = [...bookingFieldNames('', { withKind: false }), 'reason'];
          if (!applyServerErrors(error, form.setError, fields)) setFormError(error);
        },
      },
    );
  };

  return (
    <Modal
      title={`Move the ${bookingKindWord(booking.kind)}`}
      isOpen
      onOpenChange={(open) => !open && onClose()}
    >
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <FormError error={formError} />
        <BookingFields form={form} person={person} timeZone={timeZone} />
        <TextField
          label="Why"
          hint="It goes on their timeline."
          error={form.formState.errors.reason?.message}
          registration={form.register('reason')}
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={move.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={move.isPending}>
            Move
          </Button>
        </div>
      </form>
    </Modal>
  );
}
