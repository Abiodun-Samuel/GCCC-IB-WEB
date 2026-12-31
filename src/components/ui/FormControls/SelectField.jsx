import { Controller } from 'react-hook-form';
import { Select } from '../Select/Select';

/**
 * A Select bound to a form field.
 * @param {{ control: object, name: string, label: string, options: { value: string, label: string }[], selectionMode?: 'single' | 'multiple', placeholder?: string, isDisabled?: boolean, onChange?: (value: string | string[]) => void }} props
 *   `isDisabled` while its options are still loading, so it can't open empty.
 *   With `selectionMode="multiple"` the field holds an array. `onChange` is
 *   told of each choice after the field takes it, for a form where one field
 *   fills in another.
 */
export function SelectField({ control, name, label, options, selectionMode, placeholder, isDisabled = false, optional = false, onChange }) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Select
          ref={field.ref}
          label={label}
          optional={optional}
          options={options}
          selectionMode={selectionMode}
          value={field.value}
          onChange={(value) => {
            field.onChange(value);
            onChange?.(value);
          }}
          error={fieldState.error?.message}
          placeholder={placeholder}
          isDisabled={isDisabled}
        />
      )}
    />
  );
}
