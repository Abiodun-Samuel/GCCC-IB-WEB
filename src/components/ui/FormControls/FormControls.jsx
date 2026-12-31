import { Controller } from 'react-hook-form';
import { Checkbox } from '../Checkbox/Checkbox';
import { DatePicker } from '../DatePicker/DatePicker';
import { NumberStepper } from '../NumberStepper/NumberStepper';
import { Switch } from '../Switch/Switch';

export { RadioField } from './RadioField';
export { SelectField } from './SelectField';
export { TextAreaField, TextField } from './TextFields';

// The shared controls wired to React Hook Form, so forms don't repeat the
// wiring: a label, the control, its hint and error, and focus on error.

/**
 * A Checkbox bound to a boolean form field (a consent tick, for example).
 * @param {{ control: object, name: string, label: string, isDisabled?: boolean }} props
 */
export function CheckboxField({ control, name, label, isDisabled = false }) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Checkbox
          ref={field.ref}
          name={field.name}
          isSelected={Boolean(field.value)}
          onChange={field.onChange}
          error={fieldState.error?.message}
          isDisabled={isDisabled}
        >
          {label}
        </Checkbox>
      )}
    />
  );
}

/**
 * A DatePicker bound to a 'YYYY-MM-DD' form field.
 * @param {{ control: object, name: string, label: string, minValue?: string, maxValue?: string, optional?: boolean, hint?: string }} props
 */
export function DateField({ control, name, label, minValue, maxValue, optional = false, hint }) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <DatePicker
          ref={field.ref}
          label={label}
          optional={optional}
          hint={hint}
          value={field.value || null}
          onChange={field.onChange}
          minValue={minValue}
          maxValue={maxValue}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}

/**
 * A Switch bound to a boolean form field.
 * @param {{ control: object, name: string, label: string, description?: string }} props
 */
export function SwitchField({ control, name, label, description }) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => <Switch label={label} description={description} isSelected={field.value} onChange={field.onChange} />}
    />
  );
}

/**
 * A NumberStepper bound to a number form field (null when emptied).
 * @param {{ control: object, name: string, label: string, minValue?: number, maxValue?: number, optional?: boolean, hint?: string }} props
 */
export function NumberStepperField({ control, name, label, minValue, maxValue, optional = false, hint }) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <NumberStepper
          ref={field.ref}
          label={label}
          value={field.value}
          onChange={field.onChange}
          minValue={minValue}
          maxValue={maxValue}
          optional={optional}
          hint={hint}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}
