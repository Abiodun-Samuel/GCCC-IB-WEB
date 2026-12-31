import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useSession } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { FormError } from '@/components/ui/FormError/FormError';
import {
  CheckboxField,
  RadioField,
  SelectField,
  TextAreaField,
} from '@/components/ui/FormControls/FormControls';
import { useToast } from '@/components/ui/Toast/Toast';
import { formatCount } from '@/lib/format/format';
import { applyServerErrors } from '@/lib/forms/forms';
import { usePersonBookings, useRecordContact } from '../api/useActivities';
import { useStatusWords } from '../api/useFollowUpStatuses';
import { countsAsContact, KIND_OPTIONS, outcomesFor } from '../utils/activities';
import { bookingFieldNames, bookingTitle, checkBooking, emptyBooking } from '../utils/bookings';
import { canBeInvitedBack } from '../utils/journey';
import { BookingFields } from './BookingFields';
import { StopDialog } from './StopDialog';

const MAX = 2000;
const NO_BOOKING = 'none';
const NEXT = 'next.';
const schema = z
  .object({
    kind: z.string().min(1, 'Choose how.'),
    outcome: z.string().min(1, 'Choose what happened.'),
    notes: z.string().max(MAX, 'Use 2,000 characters or fewer.'),
    invited_back: z.boolean(),
    booking_id: z.string(),
    book_next: z.boolean(),
    next: z.object({
      kind: z.string(),
      due_on: z.string(),
      due_time: z.string(),
      user_ids: z.array(z.string()),
    }),
  })
  .superRefine((values, context) => {
    if (values.book_next) checkBooking(values.next, context, { path: ['next'] });
  });
const FIELDS = ['kind', 'outcome', 'notes', 'invited_back', 'booking_id', ...bookingFieldNames(NEXT)];

/**
 * "Record what happened" (round 3A, owner's option A; it replaced feedback):
 * how someone reached the person, what happened, and notes, onto the timeline
 * under their name; it can't be changed later. "For" ties it to one of their
 * open bookings, and "Book the next step" books a call or visit with it (the
 * API saves both or neither). A wrong number then offers to mark them "Not
 * reachable", and reaching a first timer not yet invited back asks whether
 * they were (phase C).
 * @param {{
 *   person: { id: string, name: string, membership: string, journey_status?: string | null, assigned_to?: { id: string } | null, added_by?: { id: string } | null, stop_status?: string | null, can?: { stop?: boolean } },
 *   timeZone: string,
 *   inputRef?: React.RefObject<HTMLTextAreaElement | null>,
 *   presetBookingId?: string | null,
 *   onPresetUsed?: () => void,
 * }} props `inputRef` lets the page bring the box into view; `presetBookingId`
 *   sets "For" to that booking once it has loaded, then `onPresetUsed` is called.
 */
export function RecordBox({ person, timeZone, inputRef, presetBookingId = null, onPresetUsed }) {
  const toast = useToast();
  const { me } = useSession();
  const record = useRecordContact(person.id);
  const bookings = usePersonBookings(person.id);
  const [formError, setFormError] = useState(null);
  const [markingUnreachable, setMarkingUnreachable] = useState(false);
  // "Not reachable" in the church's words, unless the church retired it (phase M).
  const unreachable = useStatusWords().reason('not_reachable');
  const empty = () => ({
    kind: '',
    outcome: '',
    notes: '',
    invited_back: false,
    booking_id: NO_BOOKING,
    book_next: false,
    next: emptyBooking(person, me.account.id),
  });
  const form = useForm({ resolver: zodResolver(schema), defaultValues: empty() });
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    getValues,
    reset,
    formState: { errors },
  } = form;
  const kind = useWatch({ control, name: 'kind' });
  const notes = useWatch({ control, name: 'notes' });
  const bookNext = useWatch({ control, name: 'book_next' });
  const outcome = useWatch({ control, name: 'outcome' });
  const outcomes = outcomesFor(kind);
  const asksInvitedBack = canBeInvitedBack(person) && countsAsContact(outcome);
  const open = bookings.data ?? [];
  const { ref, ...field } = register('notes');

  // An outcome that doesn't fit the new "how" is cleared (met at church is always "reached").
  useEffect(() => {
    const outcome = getValues('outcome');
    if (kind === 'met_at_church') setValue('outcome', 'reached');
    else if (outcome && !outcomesFor(kind).some((option) => option.value === outcome))
      setValue('outcome', '');
  }, [kind, getValues, setValue]);

  // Record on a booking (from the Booked card or the Today list): "For" and "How" follow it.
  useEffect(() => {
    const booking = bookings.data?.find((item) => item.id === presetBookingId);
    if (!booking) return;
    setValue('booking_id', booking.id);
    setValue('kind', booking.kind);
    onPresetUsed?.();
  }, [presetBookingId, bookings.data, setValue, onPresetUsed]);

  const onSubmit = (values) => {
    setFormError(null);
    const body = { kind: values.kind, outcome: values.outcome, notes: values.notes.trim() || null };
    if (asksInvitedBack && values.invited_back) body.invited_back = true;
    if (open.some((booking) => booking.id === values.booking_id)) body.booking_id = values.booking_id;
    if (values.book_next) body.next = values.next;
    record.mutate(body, {
      onSuccess: () => {
        reset(empty());
        toast.success(values.book_next ? 'Recorded and booked.' : 'Recorded.');
        // Only someone who may stop their follow-up is offered "Not reachable" (phase C minors).
        if (values.outcome === 'wrong_number' && !person.stop_status && person.can?.stop && unreachable?.active) {
          setMarkingUnreachable(true);
        }
      },
      onError: (error) => {
        if (!applyServerErrors(error, setError, FIELDS)) setFormError(error);
      },
    });
  };

  return (
    <>
      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        aria-label="Record what happened"
        className="flex flex-col gap-4 rounded-control bg-surface-muted p-4"
      >
        <FormError error={formError} />
        <RadioField control={control} name="kind" label="How" options={KIND_OPTIONS} />
        <RadioField control={control} name="outcome" label="Outcome" options={outcomes} />
        {asksInvitedBack && (
          <CheckboxField control={control} name="invited_back" label="I invited them back to church" />
        )}
        <TextAreaField
          label="What happened"
          optional
          hint="It goes on their timeline under your name. It can’t be changed later."
          placeholder="For example, she’ll come on Sunday."
          error={errors.notes?.message}
          rows={3}
          registration={{
            ...field,
            ref: (element) => {
              ref(element);
              if (inputRef) inputRef.current = element;
            },
          }}
        />
        {open.length > 0 && (
          <SelectField
            control={control}
            name="booking_id"
            label="For"
            options={[
              { value: NO_BOOKING, label: 'Not a booked call or visit' },
              ...open.map((booking) => ({ value: booking.id, label: bookingTitle(booking, timeZone) })),
            ]}
          />
        )}
        {/* Nobody calls or visits someone whose follow-up is stopped, so there's no next step to book. */}
        {!person.stop_status && (
          <CheckboxField control={control} name="book_next" label="Book the next step" />
        )}
        {bookNext && (
          <div className="border-l-2 border-line pl-4">
            <BookingFields
              form={form}
              person={person}
              prefix={NEXT}
              kindLabel="Next step"
              timeZone={timeZone}
            />
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-caption text-ink-muted">{`${formatCount(notes.length)} / ${formatCount(MAX)}`}</span>
          <Button type="submit" loading={record.isPending}>
            Save
          </Button>
        </div>
      </form>
      {markingUnreachable && (
        <StopDialog
          person={person}
          reason={unreachable}
          timeZone={timeZone}
          onClose={() => setMarkingUnreachable(false)}
        />
      )}
    </>
  );
}
