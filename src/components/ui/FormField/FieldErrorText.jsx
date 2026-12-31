import { CircleAlert } from 'lucide-react';

/** The classes for a field's error line (FormField, Select, RadioGroup). */
export const FIELD_ERROR_CLASSES = 'flex items-start gap-1.5 text-caption font-medium text-danger-ink';

/**
 * A field error's icon and words. The icon sits beside the first line when
 * the message wraps. Put it inside an element with FIELD_ERROR_CLASSES.
 * @param {{ children: React.ReactNode }} props
 */
export function FieldErrorText({ children }) {
  return (
    <>
      <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
      {children}
    </>
  );
}
