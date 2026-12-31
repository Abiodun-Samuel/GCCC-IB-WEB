import { Loader } from 'lucide-react';
import { cn } from '@/lib/cn';

/**
 * A loading indicator that says what is loading (read out by screen readers).
 * Takes the colour of its surroundings.
 * @param {{ label: string, className?: string }} props
 */
export function Spinner({ label, className }) {
  return (
    <span role="status" className={cn('inline-flex items-center gap-2 text-ink-muted', className)}>
      <Loader className="size-5 animate-spin" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
}
