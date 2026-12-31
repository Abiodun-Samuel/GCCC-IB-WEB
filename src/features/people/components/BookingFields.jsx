import { useEffect } from 'react';
import { useWatch } from 'react-hook-form';
import { DateField, RadioField, SelectField } from '@/components/ui/FormControls/FormControls';
import { todayIn } from '@/lib/format/format';
import { useAssignees } from '../api/usePeople';
import { BOOKING_KIND_OPTIONS, lastBookingDay, mayBeBookedFor, timeOptionsWith } from '../utils/bookings';

/**
 * A booking's fields (round 3A): call or visit, the day and time in the
 * church's zone (within a year), and who does it: Follow-up members who may
 * open the person. Shared by Book, Move and the record box's next step.
 * @param {{ form: import('react-hook-form').UseFormReturn<any>, person: { assigned_to?: { id: string } | null, added_by?: { id: string } | null }, prefix?: string, kindLabel?: string, timeZone: string }} props
 *   `prefix` is where the fields sit in the form ('next.' in the record box);
 *   `kindLabel` shows the call-or-visit choice under that label (a move keeps its kind).
 */
export function BookingFields({ form, person, prefix = '', kindLabel, timeZone }) {
  const { control, getValues, setValue } = form;
  const assignees = useAssignees();
  const time = useWatch({ control, name: `${prefix}due_time` });
  const allowed = assignees.data?.filter((account) => mayBeBookedFor(account, person));
  const options = (allowed ?? []).map((account) => ({ value: account.id, label: account.name }));

  // Who may be booked is known once the members load: a default who isn't
  // one of them (an admin outside Follow-up, say) is dropped, not hidden.
  useEffect(() => {
    if (!assignees.data) return;
    const members = new Set(
      assignees.data.filter((account) => mayBeBookedFor(account, person)).map((account) => account.id),
    );
    const chosen = getValues(`${prefix}user_ids`);
    const kept = chosen.filter((id) => members.has(id));
    if (kept.length !== chosen.length) setValue(`${prefix}user_ids`, kept);
  }, [assignees.data, person, getValues, setValue, prefix]);

  return (
    <div className="flex flex-col gap-4">
      {kindLabel && (
        <RadioField
          control={control}
          name={`${prefix}kind`}
          label={kindLabel}
          options={BOOKING_KIND_OPTIONS}
        />
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <DateField
          control={control}
          name={`${prefix}due_on`}
          label="Day"
          minValue={todayIn(timeZone)}
          maxValue={lastBookingDay(timeZone)}
        />
        <SelectField
          control={control}
          name={`${prefix}due_time`}
          label="Time"
          options={timeOptionsWith(time)}
        />
      </div>
      <SelectField
        control={control}
        name={`${prefix}user_ids`}
        label="Who"
        selectionMode="multiple"
        options={options}
        placeholder="Choose who will do it"
        isDisabled={assignees.isPending}
      />
    </div>
  );
}
