import { MapPin, Phone, UserRound, UsersRound } from 'lucide-react';
import { useWatch } from 'react-hook-form';
import { GENDERS } from '@/app/session';
import { BirthdayField } from '@/components/ui/BirthdayField/BirthdayField';
import { DateField, RadioField, SelectField, TextField } from '@/components/ui/FormControls/FormControls';
import { FormSection } from '@/components/ui/FormSection/FormSection';
import { CHOSEN_SOURCE_OPTIONS } from '../utils/labels';

/**
 * A person's details as form fields (people core spec 7.1, 2C items 1, 4 and
 * 8, and a birthday, 2F item 5), in four groups: who they are, how to reach
 * them, their address, and how
 * the church met them. Someone from the first-timer form gets "Their visit"
 * (the date of visit); everyone else "Where you met them" (place and date).
 * Shared by adding a person and editing one. Adding asks how they came in
 * (`chooseSource`; it never changes after, phase A) and shows the assignee
 * picker (`assignees`). A member (`member`: added under Members, phase O, or
 * edited) has no way in and no visit or meeting, and the phone is optional.
 * `phoneNotice` goes under the phone (the duplicate check).
 * @param {{
 *   form: { register: Function, control: object, errors: Record<string, { message?: string }> },
 *   assignees?: { value: string, label: string }[],
 *   chooseSource?: boolean,
 *   member?: boolean,
 *   today: string,
 *   onPhoneBlur?: () => void,
 *   phoneNotice?: React.ReactNode,
 * }} props
 */
export function PersonFields({
  form,
  assignees,
  chooseSource = false,
  member = false,
  today,
  onPhoneBlur,
  phoneNotice,
}) {
  const { register, control, errors } = form;
  const fromForm = useWatch({ control, name: 'source' }) === 'form';
  const text = (name, label, props = {}) => (
    <TextField
      label={label}
      autoComplete="off"
      error={errors[name]?.message}
      registration={register(name)}
      {...props}
    />
  );

  return (
    <div className="flex flex-col gap-6">
      <FormSection title="Who they are" icon={UserRound} columns={3}>
        {chooseSource && !member && (
          <div className="sm:col-span-2 xl:col-span-3">
            <RadioField control={control} name="source" label="How they came in" options={CHOSEN_SOURCE_OPTIONS} />
          </div>
        )}
        {text('first_name', 'First name')}
        {text('last_name', 'Last name', { hint: 'If they gave one.' })}
        <RadioField control={control} name="gender" label="Gender" options={GENDERS} />
        <div className="sm:col-span-2 xl:col-span-1">
          <BirthdayField control={control} label="Birthday" optional />
        </div>
      </FormSection>

      <FormSection title="How to reach them" icon={Phone} columns={3}>
        <div className="flex flex-col gap-2">
          <TextField
            label="Phone"
            type="tel"
            autoComplete="off"
            hint={member ? 'If they have one.' : undefined}
            error={errors.phone?.message}
            registration={register('phone', { onBlur: onPhoneBlur })}
          />
          {phoneNotice}
        </div>
        {text('whatsapp', 'WhatsApp number', { hint: 'Only if different from the phone.', type: 'tel' })}
        {text('email', 'Email', { type: 'email', inputMode: 'email' })}
      </FormSection>

      <FormSection title="Address" icon={MapPin} columns={3}>
        <div className="sm:col-span-2 xl:col-span-2">
          {text('address', 'Street address', { hint: 'House number and street.' })}
        </div>
        {text('area', 'Area', { hint: 'For example, Bodija.' })}
        {text('city', 'City or town')}
        {text('state', 'State')}
        {text('landmark', 'Nearest landmark', { hint: 'For example, opposite the mosque.' })}
      </FormSection>

      {member ? (
        <FormSection title="Membership" icon={UsersRound} columns={3}>
          <DateField
            control={control}
            name="member_since"
            label="Member since"
            maxValue={today}
            optional
            hint="A new member for 8 weeks from this date. Leave it empty for someone who has belonged for years."
          />
          {assignees && (
            <SelectField control={control} name="assigned_to_user_id" label="Assigned to" options={assignees} />
          )}
        </FormSection>
      ) : (
        <FormSection title={fromForm ? 'Their visit' : 'Where you met them'} icon={UsersRound} columns={3}>
          {!fromForm && text('reached_place', 'Where reached', { hint: 'For example, Bodija market.' })}
          <DateField
            control={control}
            name="reached_on"
            label={fromForm ? 'Date of visit' : 'Date reached'}
            maxValue={today}
          />
          {assignees && (
            <SelectField control={control} name="assigned_to_user_id" label="Assigned to" options={assignees} />
          )}
        </FormSection>
      )}
    </div>
  );
}
