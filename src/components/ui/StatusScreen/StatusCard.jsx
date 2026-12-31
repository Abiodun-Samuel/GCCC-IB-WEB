import { AuthCard } from '../AuthCard/AuthCard';
import { IconBadge } from '../IconBadge/IconBadge';

/**
 * One centred card saying why there's no page to show: a round icon, the
 * heading, what happened, an optional small note and the actions (stacked
 * full width on phones, side by side from 640px). StatusScreen puts it on a
 * screen of its own; PageLayout's pages show it as it is.
 * @param {{
 *   icon: import('react').ComponentType<{ className?: string }>,
 *   tone?: 'danger' | 'warning' | 'primary' | 'neutral',
 *   title: string,
 *   description?: React.ReactNode,
 *   note?: React.ReactNode,
 *   children?: React.ReactNode,
 * }} props `note` is a small line under the message, such as a support reference.
 */
export function StatusCard({ icon, tone = 'danger', title, description, note, children }) {
  const text =
    description || note ? (
      <>
        {description}
        {note && <span className="mt-1.5 block text-caption text-ink-subtle">{note}</span>}
      </>
    ) : undefined;

  return (
    <AuthCard
      data-testid="status-card"
      align="center"
      icon={<IconBadge icon={icon} tone={tone} shape="round" size="lg" />}
      title={title}
      description={text}
    >
      {children && <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">{children}</div>}
    </AuthCard>
  );
}
