import { FormField } from '../FormField/FormField';
import { Input } from '../Input/Input';
import { Textarea } from '../Textarea/Textarea';

// The text controls wired to React Hook Form, in a module of their own so a
// page that needs only these doesn't load the date picker and the select.

/**
 * A labelled text input. `registration` is `register('field')`.
 * @param {{ label: string, hint?: string, error?: string, optional?: boolean, registration: object } & React.ComponentProps<'input'>} props
 */
export function TextField({ label, hint, error, optional = false, registration, ...inputProps }) {
  return (
    <FormField label={label} hint={hint} error={error} optional={optional}>
      {(field) => (
        <Input
          id={field.inputId}
          aria-describedby={field.describedBy}
          invalid={field.invalid}
          {...inputProps}
          {...registration}
        />
      )}
    </FormField>
  );
}

/**
 * A labelled multi-line text box. `registration` is `register('field')`.
 * @param {{ label: string, hint?: string, error?: string, optional?: boolean, registration: object } & React.ComponentProps<'textarea'>} props
 */
export function TextAreaField({ label, hint, error, optional = false, registration, ...textareaProps }) {
  return (
    <FormField label={label} hint={hint} error={error} optional={optional}>
      {(field) => (
        <Textarea
          id={field.inputId}
          aria-describedby={field.describedBy}
          invalid={field.invalid}
          {...textareaProps}
          {...registration}
        />
      )}
    </FormField>
  );
}
