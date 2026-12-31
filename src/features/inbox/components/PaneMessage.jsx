import { IconBadge } from '@/components/ui/IconBadge/IconBadge';

/**
 * A few words in the middle of one of the inbox's panes: nothing here yet,
 * nothing chosen, or not available. EmptyState's layout without its card,
 * since the pane already has a border.
 * @param {{ icon: import('react').ComponentType<{ className?: string }>, title: string, children?: React.ReactNode, action?: React.ReactNode }} props
 */
export function PaneMessage({ icon, title, children, action }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-12 text-center">
      <IconBadge icon={icon} shape="round" size="md" />
      <div className="flex max-w-sm flex-col gap-1">
        <h2 className="text-section font-semibold text-ink">{title}</h2>
        {children && <p className="text-ui text-ink-muted">{children}</p>}
      </div>
      {action}
    </div>
  );
}
