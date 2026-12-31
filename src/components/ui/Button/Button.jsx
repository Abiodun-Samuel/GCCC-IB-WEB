import { LoaderCircle } from 'lucide-react';
import { cn } from '@/lib/cn';
import { CONTROL_HEIGHT, CONTROL_SQUARE, FOCUS_RING, TOUCH_HEIGHT } from '../controlSize';

// Nurvimo's button look on our tokens (dashboard redesign spec 9).
const VARIANTS = {
  primary: 'bg-action text-on-action shadow-sm shadow-primary-500/25 hover:bg-action-hover hover:shadow-md',
  secondary: 'border border-line-strong bg-surface text-ink hover:bg-surface-muted',
  soft: 'bg-accent-soft text-accent hover:bg-primary-500/20',
  ghost: 'text-accent hover:bg-accent-soft',
  danger: 'bg-danger-solid text-on-solid shadow-sm hover:brightness-95',
  // On the dark feature banners (Nurvimo's bright button on navy): navy on primary-400 is 5.7:1.
  feature: 'bg-primary-400 text-navy shadow-sm shadow-primary-500/25 hover:bg-primary-300',
  'feature-outline': 'border border-on-feature/30 text-on-feature hover:bg-on-feature/10',
};

// The fields' heights (controlSize.js), with their full tap target on touch screens (react.md).
const SIZES = {
  // The homepage's calls to action.
  lg: `${CONTROL_HEIGHT.lg} px-6 text-section`,
  md: `${CONTROL_HEIGHT.md} px-4.5 text-control ${TOUCH_HEIGHT}`,
  sm: `${CONTROL_HEIGHT.sm} px-3.5 text-ui ${TOUCH_HEIGHT}`,
  xs: `${CONTROL_HEIGHT.xs} px-3 text-ui ${TOUCH_HEIGHT}`,
  // An icon alone, square: name it with aria-label.
  icon: `${CONTROL_SQUARE} px-0`,
};

/** The shared button look, also used by Link's "button" variant and FileUpload. */
/** @param {string} [variant] @param {'lg' | 'md' | 'sm' | 'xs' | 'icon'} [size] */
export const buttonClasses = (variant = 'primary', size = 'md') =>
  cn(
    'relative inline-flex items-center justify-center gap-2 rounded-control font-medium',
    // Tailwind v4 moves elements with the `translate` and `scale` properties, so
    // those are what animate; the lift and press happen only without reduced motion.
    'transition-[background-color,border-color,color,box-shadow,translate,scale] duration-200 ease-[cubic-bezier(0.4,0,0.2,1)]',
    'motion-safe:hover:-translate-y-px motion-safe:active:scale-[0.97] active:duration-75 motion-reduce:transition-none',
    FOCUS_RING,
    'disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0 disabled:hover:shadow-none',
    VARIANTS[variant],
    SIZES[size],
  );

/**
 * A button. Defaults to type="button"; `loading` disables it and shows a
 * spinner without changing its width.
 * @param {React.ComponentProps<'button'> & { variant?: 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger' | 'feature' | 'feature-outline', size?: 'lg' | 'md' | 'sm' | 'xs' | 'icon', loading?: boolean }} props
 *   `feature` and `feature-outline` are for buttons on the dark feature banners.
 */
export function Button({ variant = 'primary', size = 'md', loading = false, disabled, type = 'button', className, children, ...props }) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonClasses(variant, size), className)}
      {...props}
    >
      {/* Faded, not hidden, while loading: hidden words would take the button's name away from screen readers. */}
      <span className={cn('inline-flex items-center gap-2', loading && 'opacity-0')}>{children}</span>
      {loading && (
        <span className="absolute inset-0 grid place-items-center">
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        </span>
      )}
    </button>
  );
}
