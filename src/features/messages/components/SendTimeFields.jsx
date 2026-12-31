import { useWatch } from 'react-hook-form';
import { DateField, RadioField, SelectField } from '@/components/ui/FormControls/FormControls';
import { addDays } from '@/lib/format/format';
import { TIME_OPTIONS } from '../utils/schedule';

const WHEN = [
  { value: 'now', label: 'Now' },
  { value: 'later', label: 'Later' },
];
/** The API takes a time from 5 minutes to 90 days ahead. */
const LAST_DAY = 90;

/**
 * When an email goes: now, or a day and a time by the church's clock. For a
 * form with messageSchema's `when`, `send_date` and `send_time` (a message;
 * a newsletter, ADR 0067).
 * @param {{ control: object, today: string }} props `today`: the church's, 'YYYY-MM-DD'
 */
export function SendTimeFields({ control, today }) {
  const when = useWatch({ control, name: 'when' });

  return (
    <>
      <RadioField control={control} name="when" label="When to send" options={WHEN} />
      {when === 'later' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <DateField control={control} name="send_date" label="Day" minValue={today} maxValue={addDays(today, LAST_DAY)} />
          <SelectField control={control} name="send_time" label="Time" options={TIME_OPTIONS} />
        </div>
      )}
    </>
  );
}
