import { Button as AriaButton } from 'react-aria-components';
import { CONTROL_SQUARE } from '@/components/ui/controlSize';
import { cn } from '@/lib/cn';

import { CONTROL_CLASSES } from './controlClasses';

export { CONTROL_CLASSES, CONTROL_OPEN_CLASSES } from './controlClasses';

/**
 * A square icon control for the header. Built on react-aria's Button, so it
 * also works as a menu's trigger. A md button's height (CONTROL_SQUARE), so
 * the theme switch lines up with Sign in or New beside it.
 * @param {{ label: string, children: React.ReactNode, badge?: string, className?: string } & import('react-aria-components').ButtonProps} props
 *   `label` names it for assistive technology (the content is an icon), so
 *   it must say what `badge` shows: the badge (a count over the corner, as
 *   the bell's unread number) is hidden from assistive technology.
 */
export function HeaderControl({ label, children, badge, className, ...props }) {
  return (
    <AriaButton
      aria-label={label}
      className={cn(CONTROL_CLASSES, 'relative', CONTROL_SQUARE, className)}
      {...props}
    >
      <span
        className="inline-flex size-5 items-center justify-center [&_svg]:size-full"
        aria-hidden="true"
      >
        {children}
      </span>
      {badge && (
        <span
          aria-hidden="true"
          className="absolute -top-1.5 -right-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-danger-solid px-1 text-micro font-semibold text-on-solid ring-2 ring-canvas"
        >
          {badge}
        </span>
      )}
    </AriaButton>
  );
}
