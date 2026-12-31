import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useSession } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { useToast } from '@/components/ui/Toast/Toast';
import { applyServerErrors } from '@/lib/forms/forms';
import { useBookActivity } from '../api/useActivities';
import { bookingFieldNames, checkBooking, emptyBooking } from '../utils/bookings';
import { BookingFields } from './BookingFields';

const schema = z
  .object({ kind: z.string(), due_on: z.string(), due_time: z.string(), user_ids: z.array(z.string()) })
  .superRefine((values, context) => checkBooking(values, context));

/**
 * "Book a call or visit" from the person's Booked card (round 3A): call or
 * visit, day, time and who, the person's member chosen at first.
 * @param {{ person: { id: string, assigned_to?: { id: string } | null, added_by?: { id: string } | null }, timeZone: string, onClose: () => void }} props
 */
export function BookDialog({ person, timeZone, onClose }) {
  const toast = useToast();
  const { me } = useSession();
  const book = useBookActivity(person.id);
  const [formError, setFormError] = useState(null);
  const form = useForm({ resolver: zodResolver(schema), defaultValues: emptyBooking(person, me.account.id) });

  const onSubmit = (values) => {
    setFormError(null);
    book.mutate(values, {
      onSuccess: () => {
        toast.success('Booked.');
        onClose();
      },
      onError: (error) => {
        if (!applyServerErrors(error, form.setError, bookingFieldNames())) setFormError(error);
      },
    });
  };

  return (
    <Modal title="Book a call or visit" isOpen onOpenChange={(open) => !open && onClose()}>
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <FormError error={formError} />
        <BookingFields form={form} person={person} kindLabel="Call or visit" timeZone={timeZone} />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={book.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={book.isPending}>
            Book
          </Button>
        </div>
      </form>
    </Modal>
  );
}
