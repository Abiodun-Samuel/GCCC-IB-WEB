import { CalendarDays } from 'lucide-react';
import { SelectField, TextAreaField, TextField } from '@/components/ui/FormControls/FormControls';
import { NO_SERVICE } from '../utils/eventSchema';
import { EditorCard } from './EditorCard';

/**
 * The services an event can be part of (item 9): None, then those in use, and
 * the event's own even when it's since been archived.
 */
function serviceOptions(services, event) {
  const own = event?.service ?? null;
  const offered = services.filter((service) => !service.archived || service.id === own?.id);
  if (own && !offered.some((service) => service.id === own.id)) offered.push(own);
  return [{ value: NO_SERVICE, label: 'None' }, ...offered.map((service) => ({ value: service.id, label: service.name }))];
}

/**
 * The event's title, words, place and service.
 * @param {{ form: { register: Function, control: object, errors: object }, services: { data?: object[], isPending: boolean }, event: object | null }} props
 */
export function EventDetailsCard({ form: { register, control, errors }, services, event }) {
  return (
    <EditorCard title="Details" icon={CalendarDays}>
      <TextField label="Title" maxLength={120} error={errors.title?.message} registration={register('title')} />
      <TextAreaField
        label="Description"
        optional
        hint="Plain words; leave a blank line between paragraphs."
        rows={6}
        maxLength={5000}
        error={errors.description?.message}
        registration={register('description')}
      />
      <TextField label="Where" optional hint="The venue or address." maxLength={200} error={errors.venue?.message} registration={register('venue')} />
      <SelectField control={control} name="service_id" label="Service" optional options={serviceOptions(services.data ?? [], event)} isDisabled={services.isPending} />
    </EditorCard>
  );
}
