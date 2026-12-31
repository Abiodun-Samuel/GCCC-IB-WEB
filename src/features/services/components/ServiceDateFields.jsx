import { DateField, SelectField } from '@/components/ui/FormControls/FormControls';
import { lastHeldOn } from '../utils/services';

/**
 * The service and the day it was held, side by side (phase O): attendance
 * and visits are both recorded against one. Choosing a service moves the day
 * to the last time it was held; the day runs from `minValue` to today.
 * The form's fields are `service_id` and `held_on`.
 * @param {{
 *   form: import('react-hook-form').UseFormReturn,
 *   services: { id: string, name: string, kind: 'weekly' | 'one_off', weekday: number | null, held_on: string | null }[],
 *   today: string,
 *   minValue?: string,
 *   onServiceChange?: (service: object) => void,
 * }} props `onServiceChange`: told of the service chosen, for a form that changes with it.
 */
export function ServiceDateFields({ form, services, today, minValue, onServiceChange }) {
  const options = services.map((service) => ({ value: service.id, label: service.name }));
  const chosen = (id) => {
    const service = services.find((each) => each.id === id);
    if (!service) return;
    const day = lastHeldOn(service, today);
    if (day) form.setValue('held_on', day, { shouldDirty: true });
    onServiceChange?.(service);
  };

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <SelectField
        control={form.control}
        name="service_id"
        label="Service"
        options={options}
        placeholder="Choose a service"
        onChange={chosen}
      />
      <DateField control={form.control} name="held_on" label="Day" minValue={minValue} maxValue={today} />
    </div>
  );
}
