import { cn } from '@/lib/cn';
import { usePageHeading } from '@/hooks/usePageHeading';

/**
 * The card on the public pages (sign-in, passwords, joining), after Nurvimo's
 * AuthCardShell: a bordered card with a soft shadow and a thin blue line along
 * the top, the page's heading and a line under it, the content, and an
 * optional footer line. Names the tab and focuses the heading like PageHeader.
 * @param {{
 *   title: string,
 *   description?: React.ReactNode,
 *   footer?: React.ReactNode,
 *   icon?: React.ReactNode,
 *   align?: 'start' | 'center',
 *   width?: 'default' | 'wide',
 *   className?: string,
 *   children?: React.ReactNode,
 * } & React.ComponentProps<'div'>} props `icon` sits above the heading (an IconBadge);
 *   `align="center"` centres everything, for whole-screen messages (StatusScreen);
 *   `width="wide"` lets the public layout widen to 672px around it (a long form).
 */
export function AuthCard({ title, description, footer, icon, align = 'start', width = 'default', className, children, ...props }) {
  const heading = usePageHeading(title);
  const centred = align === 'center';

  return (
    // overflow-clip, not overflow-hidden: it clips the same, but isn't a scroll
    // container, so a sticky row inside (the first-timer form's buttons) sticks
    // to the screen (2D final review).
    <div
      data-width={width === 'wide' ? 'wide' : undefined}
      className={cn(
        'relative w-full overflow-clip rounded-control border border-line bg-surface px-6 py-8 shadow-(--auth-shadow) sm:px-8',
        centred && 'text-center',
        className,
      )}
      {...props}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-12 top-0 h-px bg-linear-to-r from-transparent via-primary-400/70 to-transparent"
      />
      <div className={cn('mb-6 flex flex-col gap-1.5', centred && 'items-center')}>
        {icon && <div className="mb-3">{icon}</div>}
        <h1
          ref={heading}
          tabIndex={-1}
          className="text-title font-bold tracking-tight text-balance text-ink outline-none"
        >
          {title}
        </h1>
        {description && <p className="text-ui text-ink-muted">{description}</p>}
      </div>
      {children}
      {footer && <p className="mt-6 text-center text-ui text-ink-muted">{footer}</p>}
    </div>
  );
}
