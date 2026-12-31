import { cn } from '@/lib/cn';
import { CONTROL_HEIGHT, FIELD_LOOK, TOUCH_HEIGHT } from '../controlSize';

/**
 * The shared text-control look (inputs and textareas): the buttons' height,
 * Nurvimo's light border, and 16px words on touch screens, so iOS doesn't
 * zoom on focus.
 */
export const controlClasses = (invalid = false) =>
  cn(
    'block w-full px-3.5 py-1.5 transition-colors duration-150 placeholder:text-ink-subtle',
    CONTROL_HEIGHT.md,
    TOUCH_HEIGHT,
    FIELD_LOOK,
    'disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-muted',
    // The border stays red on focus, so a 1px red ring thickens it there: focus stays visible.
    invalid && 'border-danger-solid hover:border-danger-solid focus:border-danger-solid focus:ring-1 focus:ring-danger-solid',
  );

/**
 * A text input. Works with React Hook Form's `register` (pass its props).
 * @param {React.ComponentProps<'input'> & { invalid?: boolean }} props
 */
export function Input({ invalid = false, className, ...props }) {
  return <input aria-invalid={invalid || undefined} className={cn(controlClasses(invalid), className)} {...props} />;
}
