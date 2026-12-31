import { IconBadge } from '../IconBadge/IconBadge';
import { Link } from '../Link/Link';

/**
 * A page for something that isn't there (a church, an account, a person, a
 * unit): an icon badge for what it is, the page's heading, why it might be
 * missing, and the way back, centred on the page (2F item 1). For an empty
 * list inside a page, use EmptyState.
 * @param {{
 *   icon: import('react').ComponentType<{ className?: string }>,
 *   title: string,
 *   description: React.ReactNode,
 *   action: { to: string, label: string },
 * }} props
 */
export function NotFoundState({ icon, title, description, action }) {
  return (
    <div data-not-found="" className="mx-auto flex max-w-md flex-col items-center gap-5 py-12 text-center sm:py-16">
      <IconBadge icon={icon} tone="neutral" shape="round" size="lg" className="ring-8 ring-accent-soft" />
      <div className="flex flex-col gap-2">
        <h1 className="text-title font-semibold text-ink">{title}</h1>
        <p className="text-ui leading-relaxed text-ink-muted">{description}</p>
      </div>
      <Link to={action.to} variant="button" buttonVariant="secondary">
        {action.label}
      </Link>
    </div>
  );
}
