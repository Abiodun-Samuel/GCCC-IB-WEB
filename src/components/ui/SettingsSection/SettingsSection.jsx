import { useId } from 'react';
import { cn } from '@/lib/cn';
import { IconBadge } from '../IconBadge/IconBadge';

/**
 * One part of a settings-style page (2C item 5): its title and a line about
 * it, then its content (usually a Card). From 1280px the text takes a third
 * of the width and the content the other two; below that they stack. Pages
 * stack these to use the whole width without stretching a form across it.
 * @param {{ title: string, description?: React.ReactNode, icon?: import('react').ComponentType<{ className?: string }>, children: React.ReactNode, layout?: 'beside' | 'stacked', id?: string, className?: string }} props
 *   `icon`: the round icon by its title (design A).
 *   `layout`: `beside` (default) as above; `stacked` keeps the content under the text at the
 *   whole width, for a table, which needs the room to be a table.
 *   `id`: for a link to this part of the page (`/dashboard/profile#email-notifications`).
 */
export function SettingsSection({ title, description, icon, children, layout = 'beside', id, className }) {
  const headingId = useId();
  const beside = layout === 'beside';

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cn('grid scroll-mt-24 gap-4', beside && 'xl:grid-cols-3 xl:gap-8', className)}
    >
      <div className="flex items-start gap-3">
        {icon && <IconBadge icon={icon} shape="round" tone="brand" />}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 id={headingId} className="text-section font-semibold text-ink">
            {title}
          </h2>
          {description && <p className="text-ui text-ink-muted">{description}</p>}
        </div>
      </div>
      <div className={cn('min-w-0', beside && 'xl:col-span-2')}>{children}</div>
    </section>
  );
}
