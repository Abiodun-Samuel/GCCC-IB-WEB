import { useId } from 'react';
import { FIELD_ERROR_CLASSES, FieldErrorText } from './FieldErrorText';
import { OptionalMark } from './OptionalMark';

/**
 * A labelled field with its hint and error. `children` receives the ids to put
 * on the control: `{ inputId, describedBy, invalid }`.
 * @param {{ label: string, hint?: string, error?: string, required?: boolean, optional?: boolean, children: (field: { inputId: string, describedBy: string | undefined, invalid: boolean }) => React.ReactNode }} props
 *   `optional` adds " (optional)" to the label, on forms where some answers aren't needed.
 */
export function FormField({ label, hint, error, required = false, optional = false, children }) {
  const id = useId();
  const inputId = `${id}-input`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-ui font-medium text-ink">
        {label}
        {optional && <OptionalMark />}
        {required && (
          <span className="text-danger-ink" aria-hidden="true">
            {' '}*
          </span>
        )}
      </label>
      {children({ inputId, describedBy, invalid: Boolean(error) })}
      {hint && (
        <p id={hintId} className="text-caption text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className={FIELD_ERROR_CLASSES}>
          <FieldErrorText>{error}</FieldErrorText>
        </p>
      )}
    </div>
  );
}
