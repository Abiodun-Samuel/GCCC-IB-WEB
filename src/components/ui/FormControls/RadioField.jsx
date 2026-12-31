import { Controller } from 'react-hook-form';
import { RadioGroup } from '../RadioGroup/RadioGroup';

/**
 * A RadioGroup bound to a form field.
 * @param {{ control: object, name: string, label: string, options: { value: string, label: string }[] }} props
 */
export function RadioField({ control, name, label, options, optional = false }) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <RadioGroup
          ref={field.ref}
          label={label}
          optional={optional}
          options={options}
          value={field.value}
          onChange={field.onChange}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}
