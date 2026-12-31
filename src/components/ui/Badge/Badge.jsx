import { cn } from '@/lib/cn';

const TONES = {
  neutral: 'bg-surface-muted text-ink-muted ring-1 ring-inset ring-line',
  brand: 'bg-info-soft text-info-ink',
  success: 'bg-success-soft text-success-ink',
  warning: 'bg-warning-soft text-warning-ink',
  danger: 'bg-danger-soft text-danger-ink',
};

const SIZES = {
  xs: 'h-5 gap-1 px-2 text-micro',
  sm: 'h-6 gap-1 px-2.5 text-caption',
  md: 'h-7 gap-1.5 px-3 text-ui',
};

/**
 * A short status label, a soft pill. Always words, never colour alone.
 * @param {{ tone?: 'neutral' | 'brand' | 'success' | 'warning' | 'danger', size?: 'xs' | 'sm' | 'md', icon?: import('lucide-react').LucideIcon, children: React.ReactNode, className?: string }} props
 *   `icon` sits before the words (a status's icon), never instead of them.
 */
export function Badge({ tone = 'neutral', size = 'sm', icon: Icon, children, className }) {
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center justify-center whitespace-nowrap rounded-full font-medium',
        SIZES[size],
        TONES[tone],
        className,
      )}
    >
      {Icon && <Icon className="size-3 shrink-0" strokeWidth={2.25} aria-hidden="true" />}
      {children}
    </span>
  );
}
