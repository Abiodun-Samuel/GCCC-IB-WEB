import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/cn';

// Nurvimo's soft alert (UI polish round 2, item 4): a very soft tinted box with
// a tinted border and text in the tone's colour, small type, a small icon.
const VARIANTS = {
  info: { icon: Info, tone: 'border-info-line bg-info-soft text-info-ink', iconTone: 'text-info-solid', role: 'status' },
  success: {
    icon: CircleCheck,
    tone: 'border-success-line bg-success-soft text-success-ink',
    iconTone: 'text-success-solid',
    role: 'status',
  },
  warning: {
    icon: TriangleAlert,
    tone: 'border-warning-line bg-warning-soft text-warning-ink',
    iconTone: 'text-warning-solid',
    role: 'status',
  },
  error: { icon: CircleAlert, tone: 'border-danger-line bg-danger-soft text-danger-ink', iconTone: 'text-danger-solid', role: 'alert' },
};

/**
 * A message box. Errors are announced at once (role="alert"); the others are
 * polite (role="status"). Always an icon and words, never colour alone.
 * @param {{ variant?: 'info' | 'success' | 'warning' | 'error', title?: string, children?: React.ReactNode, action?: React.ReactNode, className?: string, ref?: React.Ref<HTMLDivElement> }} props
 *   `action` is a control shown at the end, such as a "Try again" button.
 */
export function Alert({ variant = 'info', title, children, action, className, ref }) {
  const { icon: Icon, tone, iconTone, role } = VARIANTS[variant];

  return (
    <div
      ref={ref}
      role={role}
      className={cn(
        'flex w-full gap-2.5 rounded-control border px-3.5 py-2.5',
        children ? 'items-start' : 'items-center',
        tone,
        className,
      )}
    >
      <Icon className={cn('mt-0.5 size-4 shrink-0', iconTone)} strokeWidth={2} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <p className="text-ui font-medium">{title}</p>}
        {children && <div className={cn('text-caption opacity-85', title && 'mt-0.5')}>{children}</div>}
      </div>
      {action && <div className="shrink-0 self-center">{action}</div>}
    </div>
  );
}
