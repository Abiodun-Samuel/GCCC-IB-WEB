import { cn } from '@/lib/cn';
import { controlClasses } from '../Input/Input';

/**
 * A multi-line text box with the fields' look, three lines tall and taller
 * on demand. Works with React Hook Form's `register` (pass its props).
 * @param {React.ComponentProps<'textarea'> & { invalid?: boolean }} props
 */
export function Textarea({ invalid = false, rows = 3, className, ...props }) {
  return (
    <textarea
      rows={rows}
      aria-invalid={invalid || undefined}
      className={cn(controlClasses(invalid), 'resize-y', className)}
      {...props}
    />
  );
}
