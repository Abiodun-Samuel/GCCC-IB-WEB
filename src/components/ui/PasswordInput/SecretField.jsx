import { FormField } from '../FormField/FormField';
import { PasswordInput } from './PasswordInput';

/**
 * A key or password of a service's, in a form: never shown once saved, only
 * that there is one, so an empty field keeps it (say so in `hint`).
 * @param {{ label: string, noun: string, hint?: string, error?: string, registration: object }} props
 *   `noun` for the eye button ("key", "password"); `registration` is `register('field')`
 */
export function SecretField({ label, noun, hint, error, registration }) {
  return (
    <FormField label={label} hint={hint} error={error}>
      {(field) => (
        <PasswordInput
          id={field.inputId}
          aria-describedby={field.describedBy}
          invalid={field.invalid}
          noun={noun}
          // Not a password of theirs: browsers ignore "off" here and would fill in their own sign-in.
          autoComplete="new-password"
          {...registration}
        />
      )}
    </FormField>
  );
}
