import { cn } from '@/lib/cn';

const TONES = {
  primary: 'bg-info-soft text-info-ink',
  success: 'bg-success-soft text-success-ink',
  warning: 'bg-warning-soft text-warning-ink',
  danger: 'bg-danger-soft text-danger-ink',
  neutral: 'bg-surface-muted text-ink-muted',
  feature: 'bg-on-feature/10 text-primary-300',
  // The round icon by a card's or section's title (design A): Panel, FormSection, SettingsSection, ChartFigure.
  brand: 'bg-primary-100 text-primary-700',
};

const SIZES = {
  sm: { box: 'size-9', icon: 'size-5' },
  md: { box: 'size-11', icon: 'size-6' },
  lg: { box: 'size-14', icon: 'size-8' },
};

/**
 * An icon on a soft tinted square or circle: decoration beside a label that
 * already says what it is, so it is hidden from assistive technology.
 * @param {{
 *   icon: import('react').ComponentType<{ className?: string, 'aria-hidden'?: string }>,
 *   tone?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral' | 'feature' | 'brand',
 *   shape?: 'square' | 'round',
 *   size?: 'sm' | 'md' | 'lg',
 *   className?: string,
 * }} props `feature` is for icons on the dark feature panels; `brand` is the round icon by a title.
 */
export function IconBadge({ icon: Icon, tone = 'primary', shape = 'square', size = 'sm', className }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center',
        shape === 'round' ? 'rounded-full' : 'rounded-control',
        SIZES[size].box,
        TONES[tone],
        className,
      )}
    >
      <Icon className={SIZES[size].icon} aria-hidden="true" />
    </span>
  );
}
