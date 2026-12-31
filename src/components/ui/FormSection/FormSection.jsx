import { useId } from 'react';
import { cn } from '@/lib/cn';
import { IconBadge } from '../IconBadge/IconBadge';

const COLUMNS = {
  1: 'grid gap-5',
  2: 'grid gap-5 sm:grid-cols-2',
  3: 'grid gap-5 sm:grid-cols-2 xl:grid-cols-3',
};

/**
 * A titled group of form fields: a fieldset named by its title, shown as an
 * icon badge, the title and an optional line under it, then the fields in a
 * grid. Groups after the first are set off by a rule, so a long form reads
 * in parts.
 * @param {{
 *   title: string,
 *   description?: React.ReactNode,
 *   icon?: import('react').ComponentType<{ className?: string }>,
 *   columns?: 1 | 2 | 3,
 *   children: React.ReactNode,
 *   className?: string,
 * }} props `columns`: the most columns the fields use (two from 640px, three from 1280px).
 */
export function FormSection({ title, description, icon, columns = 2, children, className }) {
  const descriptionId = useId();

  return (
    <fieldset
      aria-describedby={description ? descriptionId : undefined}
      className={cn('min-w-0 border-t border-line pt-6 first:border-t-0 first:pt-0', className)}
    >
      {/* The legend names the group; the heading below shows it (a legend can't be laid out freely). */}
      <legend className="sr-only">{title}</legend>
      <div className="mb-5 flex items-center gap-3">
        {icon && <IconBadge icon={icon} shape="round" tone="brand" />}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p aria-hidden="true" className="text-section font-semibold text-ink">
            {title}
          </p>
          {description && (
            <p id={descriptionId} className="text-caption text-ink-muted">
              {description}
            </p>
          )}
        </div>
      </div>
      <div data-fields className={COLUMNS[columns]}>
        {children}
      </div>
    </fieldset>
  );
}
