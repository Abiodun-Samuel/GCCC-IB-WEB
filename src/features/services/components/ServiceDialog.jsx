import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button/Button';
import { DateField, RadioField, SelectField, TextField } from '@/components/ui/FormControls/FormControls';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { useToast } from '@/components/ui/Toast/Toast';
import { applyServerErrors } from '@/lib/forms/forms';
import { todayIn } from '@/lib/format/format';
import { useSaveService } from '../api/useServices';
import {
  SERVICE_KIND_OPTIONS,
  SERVICE_MODE_OPTIONS,
  serviceTimeOptionsWith,
  WEEKDAY_OPTIONS,
} from '../utils/services';

// The API's limits (SaveServiceRequest).
const NAME_MAX = 60;
const LINK_MAX = 500;
const FIELDS = ['name', 'kind', 'mode', 'weekday', 'held_on', 'starts_at', 'ends_at', 'meeting_url'];
// An end time is optional: this choice is none.
const NO_END = 'none';

/** A link the API takes: the whole https address. */
function isHttpsLink(value) {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

const schema = z
  .object({
    name: z.string().trim().min(1, 'Give the service a name.').max(NAME_MAX),
    kind: z.enum(['weekly', 'one_off']),
    mode: z.enum(['onsite', 'online']),
    weekday: z.string().nullable(),
    held_on: z.string().nullable(),
    starts_at: z.string({ error: 'Choose a time.' }),
    ends_at: z.string(),
    meeting_url: z.string().trim().max(LINK_MAX, `The link must be ${LINK_MAX} characters or fewer.`),
  })
  .superRefine((values, context) => {
    if (values.kind === 'weekly' && values.weekday === null)
      context.addIssue({ code: 'custom', path: ['weekday'], message: 'Choose the day it’s on.' });
    if (values.kind === 'one_off' && !values.held_on)
      context.addIssue({ code: 'custom', path: ['held_on'], message: 'Choose the date it’s on.' });
    if (values.ends_at !== NO_END && values.ends_at <= values.starts_at)
      context.addIssue({ code: 'custom', path: ['ends_at'], message: 'It must end after it starts.' });
    if (values.mode === 'online' && values.meeting_url && !isHttpsLink(values.meeting_url))
      context.addIssue({
        code: 'custom',
        path: ['meeting_url'],
        message: 'Enter the full link, starting with https://.',
      });
  });

const blank = {
  name: '',
  kind: 'weekly',
  mode: 'onsite',
  weekday: null,
  held_on: null,
  starts_at: null,
  ends_at: NO_END,
  meeting_url: '',
};

const fromService = (service) => ({
  name: service.name,
  kind: service.kind,
  mode: service.mode,
  weekday: service.weekday === null ? null : String(service.weekday),
  held_on: service.held_on,
  starts_at: service.starts_at,
  ends_at: service.ends_at ?? NO_END,
  meeting_url: service.meeting_url ?? '',
});

/**
 * What the API takes: the day or the date for the kind, no end as null, and
 * a meeting link only for an online service (onsite clears it). A change
 * never sends the kind (fixed once made), nor an unchanged date (a past
 * one-off would otherwise be refused as past).
 */
function bodyOf(values, service) {
  const {
    kind,
    weekday,
    held_on: heldOn,
    name,
    mode,
    starts_at: startsAt,
    ends_at: endsAt,
    meeting_url: link,
  } = values;
  const when =
    kind === 'weekly' ? { weekday: Number(weekday) } : heldOn !== service?.held_on ? { held_on: heldOn } : {};
  return {
    name: name.trim(),
    ...(service ? {} : { kind }),
    mode,
    ...when,
    starts_at: startsAt,
    ends_at: endsAt === NO_END ? null : endsAt,
    meeting_url: mode === 'online' ? link.trim() || null : null,
  };
}

/**
 * Adds a service or changes one (phase D, phase O): its name, weekly on a
 * day or once on a date, onsite or online with its meeting link, and its
 * times in the church's time, the end optional. Mount it only while it's open.
 * @param {{ service?: object, timeZone: string, onClose: () => void }} props
 */
export function ServiceDialog({ service, timeZone, onClose }) {
  const toast = useToast();
  const save = useSaveService();
  const [formError, setFormError] = useState(null);
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: service ? fromService(service) : blank,
  });
  const { control, register, formState } = form;
  const [kind, mode, startsAt, endsAt] = useWatch({
    control,
    name: ['kind', 'mode', 'starts_at', 'ends_at'],
  });
  const endOptions = [
    { value: NO_END, label: 'No end time' },
    ...serviceTimeOptionsWith(endsAt === NO_END ? null : endsAt),
  ];

  const onSubmit = (values) => {
    setFormError(null);
    save.mutate(
      { id: service?.id, body: bodyOf(values, service) },
      {
        onSuccess: () => {
          toast.success(service ? 'Service saved' : 'Service added');
          onClose();
        },
        onError: (error) => {
          if (!applyServerErrors(error, form.setError, FIELDS)) setFormError(error);
        },
      },
    );
  };

  return (
    <Modal
      title={service ? `Edit ${service.name}` : 'Add a service'}
      isOpen
      onOpenChange={(open) => !open && onClose()}
    >
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <FormError error={formError} />
        <TextField
          label="Name"
          maxLength={NAME_MAX}
          error={formState.errors.name?.message}
          registration={register('name')}
        />
        {!service && (
          <RadioField control={control} name="kind" label="How often" options={SERVICE_KIND_OPTIONS} />
        )}
        {kind === 'weekly' ? (
          <SelectField
            control={control}
            name="weekday"
            label="Day"
            options={WEEKDAY_OPTIONS}
            placeholder="Choose a day"
          />
        ) : (
          <DateField control={control} name="held_on" label="Date" minValue={todayIn(timeZone)} />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            control={control}
            name="starts_at"
            label="Starts"
            options={serviceTimeOptionsWith(startsAt)}
            placeholder="Choose a time"
          />
          <SelectField control={control} name="ends_at" label="Ends" options={endOptions} />
        </div>
        <RadioField control={control} name="mode" label="Where" options={SERVICE_MODE_OPTIONS} />
        {mode === 'online' && (
          <TextField
            label="Meeting link"
            optional
            type="url"
            inputMode="url"
            autoComplete="off"
            maxLength={LINK_MAX}
            placeholder="https://"
            hint="The link people use to join the service."
            error={formState.errors.meeting_url?.message}
            registration={register('meeting_url')}
          />
        )}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={save.isPending}>
            {service ? 'Save' : 'Add service'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
