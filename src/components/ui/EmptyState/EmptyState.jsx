import { Inbox } from 'lucide-react';
import { IconBadge } from '../IconBadge/IconBadge';

/**
 * What to show when a list has nothing in it, and what to do next. Nurvimo's
 * look: a centred card with a haloed icon.
 * @param {{ title: string, description?: React.ReactNode, action?: React.ReactNode, icon?: import('react').ComponentType<{ className?: string }> }} props
 */
export function EmptyState({ title, description, action, icon = Inbox }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-control border border-line bg-surface px-6 py-10 text-center">
      <IconBadge icon={icon} shape="round" size="md" className="ring-8 ring-accent-soft" />
      <div className="flex max-w-md flex-col gap-1.5">
        <h2 className="text-section font-semibold text-ink">{title}</h2>
        {description && <p className="text-ui leading-relaxed text-ink-muted">{description}</p>}
      </div>
      {action && <div className="mt-1 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  );
}
