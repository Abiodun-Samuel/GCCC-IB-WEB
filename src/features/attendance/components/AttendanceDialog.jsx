import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useSession } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { NumberStepperField, TextAreaField } from '@/components/ui/FormControls/FormControls';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { useToast } from '@/components/ui/Toast/Toast';
import { lastHeldOn, latestService, ServiceDateFields } from '@/features/services';
import { applyServerErrors } from '@/lib/forms/forms';
import { addDays, formatChurchDate, formatCount, todayIn } from '@/lib/format/format';
import { useAttendanceSetup, useSaveAttendance } from '../api/useAttendance';
import { GROUPS } from '../utils/attendance';

// The API's limits (SaveAttendanceRequest): a group up to 20,000, online up to
// a million, a note of 500, and attendance back a year at most.
const MAX_GROUP = 20_000;
const MAX_ONLINE = 1_000_000;
const NOTE_MAX = 500;
const RECORDABLE_DAYS = 365;
const FIELDS = ['service_id', 'held_on', 'men', 'women', 'children', 'online', 'note'];

const howMany = z
  .number({ error: 'Enter how many, 0 if none.' })
  .int()
  .min(0, 'It can’t be less than 0.')
  .max(MAX_GROUP, `It can’t be more than ${formatCount(MAX_GROUP)}.`);

const numbers = {
  // Onsite or online: the service's, set with it; never sent.
  mode: z.enum(['onsite', 'online']),
  men: howMany,
  women: howMany,
  children: howMany,
  online: z
    .number()
    .int()
    .min(0)
    .max(MAX_ONLINE, `It can’t be more than ${formatCount(MAX_ONLINE)}.`)
    .nullable(),
  note: z.string().max(NOTE_MAX),
};

/** An online service's only number is needed. */
function onlineNumberGiven(values, context) {
  if (values.mode === 'online' && values.online === null)
    context.addIssue({ code: 'custom', path: ['online'], message: 'Enter how many joined online.' });
}

const editSchema = z.object(numbers).superRefine(onlineNumberGiven);
const recordSchema = z
  .object({
    service_id: z.string({ error: 'Choose a service.' }),
    held_on: z.string({ error: 'Choose the day.' }),
    ...numbers,
  })
  .superRefine(onlineNumberGiven);

function blank(services, today) {
  const service = latestService(services, today);
  return {
    service_id: service?.id ?? null,
    held_on: service ? lastHeldOn(service, today) : null,
    mode: service?.mode ?? 'onsite',
    men: 0,
    women: 0,
    children: 0,
    online: null,
    note: '',
  };
}

const fromAttendance = (attendance) => ({
  mode: attendance.service.mode,
  men: attendance.men,
  women: attendance.women,
  children: attendance.children,
  online: attendance.online,
  note: attendance.note ?? '',
});

/** What the API takes of a form's values: an online service's online number only, and a blank note as none. */
function bodyOf({ mode, men, women, children, online, note, ...rest }) {
  return {
    ...rest,
    ...(mode === 'online' ? { online } : { men, women, children, online }),
    note: note.trim() || null,
  };
}

/** Only the fields an edit changed, so two ushers on the same attendance don't undo each other. */
const changesIn = (values, dirtyFields) =>
  Object.fromEntries(Object.entries(bodyOf(values)).filter(([field]) => dirtyFields[field]));

/** Men, women and children added up as they're entered. */
function InPerson({ control }) {
  const id = useId();
  const groups = useWatch({ control, name: GROUPS.map(({ key }) => key) });
  const total = groups.reduce((sum, value) => sum + (value ?? 0), 0);

  return (
    <div className="flex items-center justify-between gap-4 rounded-control bg-surface-muted px-4 py-3">
      <span id={id} className="text-ui font-semibold">
        In person
      </span>
      <output aria-labelledby={id} className="text-stat font-semibold tabular-nums">
        {formatCount(total)}
      </output>
    </div>
  );
}

/**
 * Records a service's attendance (`attendance` left out) or changes open
 * attendance (phase O). An onsite service: men, women and children (large
 * steppers, for counting at the door) with their total, and how many joined
 * online if known; an online service: how many joined, nothing else. New
 * attendance starts on the service held most recently and its day; an edit
 * sends only what it changed. Mount it only while it's open.
 * @param {{ attendance?: object, onClose: () => void }} props
 */
export function AttendanceDialog({ attendance, onClose }) {
  const toast = useToast();
  const { me } = useSession();
  const save = useSaveAttendance();
  const setup = useAttendanceSetup();
  const services = setup.data?.services ?? [];
  const today = todayIn(me.church.timezone);
  const [formError, setFormError] = useState(null);
  const form = useForm({
    resolver: zodResolver(attendance ? editSchema : recordSchema),
    defaultValues: attendance ? fromAttendance(attendance) : blank(services, today),
  });
  const { control, register } = form;
  const mode = useWatch({ control, name: 'mode' });
  // Read while drawing, or React Hook Form doesn't keep them up to date.
  const { errors, dirtyFields } = form.formState;

  const onSubmit = (values) => {
    setFormError(null);
    const body = attendance ? changesIn(values, dirtyFields) : bodyOf(values);
    if (Object.keys(body).length === 0) {
      onClose();
      return;
    }
    save.mutate(
      { id: attendance?.id, body },
      {
        onSuccess: () => {
          toast.success(attendance ? 'Attendance saved' : 'Attendance recorded');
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
      title={
        attendance
          ? `Edit attendance: ${attendance.service.name}, ${formatChurchDate(attendance.held_on)}`
          : 'Record attendance'
      }
      isOpen
      onOpenChange={(open) => !open && onClose()}
    >
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <FormError error={formError} />
        {!attendance && (
          <ServiceDateFields
            form={form}
            services={services}
            today={today}
            minValue={addDays(today, -RECORDABLE_DAYS)}
            onServiceChange={(service) => form.setValue('mode', service.mode)}
          />
        )}
        {mode === 'online' ? (
          <>
            <p className="text-ui text-ink-muted">An online service: record how many joined.</p>
            <NumberStepperField
              control={control}
              name="online"
              label="Online"
              minValue={0}
              maxValue={MAX_ONLINE}
            />
          </>
        ) : (
          <>
            <fieldset className="flex flex-col gap-4">
              <legend className="mb-4 text-ui font-semibold">Who came in person</legend>
              <div className="grid gap-4 sm:grid-cols-3">
                {GROUPS.map(({ key, label }) => (
                  <NumberStepperField
                    key={key}
                    control={control}
                    name={key}
                    label={label}
                    minValue={0}
                    maxValue={MAX_GROUP}
                  />
                ))}
              </div>
              <InPerson control={control} />
            </fieldset>
            <NumberStepperField
              control={control}
              name="online"
              label="Online"
              minValue={0}
              maxValue={MAX_ONLINE}
              optional
              hint="How many joined online, if you know."
            />
          </>
        )}
        <TextAreaField
          label="Note"
          optional
          rows={2}
          maxLength={NOTE_MAX}
          error={errors.note?.message}
          registration={register('note')}
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={save.isPending}>
            Save attendance
          </Button>
        </div>
      </form>
    </Modal>
  );
}
