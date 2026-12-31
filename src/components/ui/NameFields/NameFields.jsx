// The fields' own module, so a public page doesn't load the date picker and the select.
import { TextField } from '../FormControls/TextFields';

/**
 * A person's first and last name (ADR 0012): side by side from 640px,
 * stacked on phones. Register `first_name` and `last_name` in the form.
 * @param {{
 *   register: import('react-hook-form').UseFormRegister<any>,
 *   errors: Record<string, { message?: string } | undefined>,
 *   autoComplete?: boolean,
 * }} props `autoComplete` is for the person's own name (join, own profile);
 *   leave it off when entering someone else's, so the browser doesn't offer yours.
 */
export function NameFields({ register, errors, autoComplete = false }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <TextField
        label="First name"
        error={errors.first_name?.message}
        autoComplete={autoComplete ? 'given-name' : 'off'}
        registration={register('first_name')}
      />
      <TextField
        label="Last name"
        error={errors.last_name?.message}
        autoComplete={autoComplete ? 'family-name' : 'off'}
        registration={register('last_name')}
      />
    </div>
  );
}
