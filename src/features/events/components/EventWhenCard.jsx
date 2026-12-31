import { Clock3 } from 'lucide-react';
import { useEffect } from 'react';
import { useWatch } from 'react-hook-form';
import { DateField, SelectField } from '@/components/ui/FormControls/FormControls';
import { eventTimeOptions, moveEnd, whenInWords } from '../utils/eventTime';
import { EditorCard } from './EditorCard';

const SPAN = ['starts_on', 'starts_time', 'ends_on', 'ends_time'];
const spanOf = (values) => Object.fromEntries(SPAN.map((name) => [name, values[name]]));

/**
 * When the event starts and ends, a day and a time on a line each, then the
 * two in words. Moving the start moves the end with it, so the event keeps
 * its length (phase Q item 6).
 * @param {{ form: { control: object, subscribe: Function, getValues: Function, setValue: Function }, timeZone: string }} props
 */
export function EventWhenCard({ form: { control, subscribe, getValues, setValue }, timeZone }) {
  const [startsOn, startsTime, endsOn, endsTime] = useWatch({ control, name: SPAN });
  const words = whenInWords({ starts_on: startsOn, starts_time: startsTime, ends_on: endsOn, ends_time: endsTime });

  // Follows each change to the form, so a moved start can take the end along by the length it had before.
  useEffect(() => {
    let before = spanOf(getValues());
    return subscribe({
      formState: { values: true },
      callback: ({ values, name }) => {
        if (name === 'starts_on' || name === 'starts_time') {
          const end = moveEnd(before, values);
          if (end && (end.ends_on !== values.ends_on || end.ends_time !== values.ends_time)) {
            setValue('ends_on', end.ends_on, { shouldDirty: true });
            setValue('ends_time', end.ends_time, { shouldDirty: true });
          }
        }
        before = spanOf(getValues());
      },
    });
  }, [subscribe, getValues, setValue]);

  return (
    <EditorCard title="Date and time" icon={Clock3} description={`In the church’s time (${timeZone}).`} columns={2}>
      <DateField control={control} name="starts_on" label="Starts on" />
      <SelectField control={control} name="starts_time" label="Start time" options={eventTimeOptions(startsTime)} />
      <DateField control={control} name="ends_on" label="Ends on" />
      <SelectField control={control} name="ends_time" label="End time" options={eventTimeOptions(endsTime)} />
      {words && (
        <p aria-live="polite" className="text-ui font-medium text-ink sm:col-span-2">
          {words}
        </p>
      )}
    </EditorCard>
  );
}
