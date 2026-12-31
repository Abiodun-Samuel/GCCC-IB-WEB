import { usePageHeading } from '@/hooks/usePageHeading';
import { BackLink } from '../BackLink/BackLink';
import { IconBadge } from '../IconBadge/IconBadge';

/**
 * The page's title (its one h1) with its icon medallion and a one-line
 * description, over a rule. The actions sit to the right while the title
 * keeps at least 16rem beside them; otherwise they wrap onto the next line,
 * so many buttons never squeeze the title (2D item 7).
 * A page opened from a list has a small "← List" link above (2C item 14).
 * Also names the tab and moves focus to the heading on every page after the first.
 * @param {{
 *   title: string,
 *   description?: React.ReactNode,
 *   actions?: React.ReactNode,
 *   icon?: import('react').ComponentType<{ className?: string }>,
 *   back?: { to: string, label: string, state?: unknown },
 * }} props `back.label` names where it goes ("Follow-up"); it's read as "Back to Follow-up".
 */
export function PageHeader({ title, description, actions, icon, back }) {
  const heading = usePageHeading(title);

  return (
    <div className="mb-6 flex flex-col gap-3 border-b border-line pb-5">
      {back && <BackLink {...back} />}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex min-w-64 flex-1 items-start gap-3.5">
          {icon && <IconBadge icon={icon} size="md" className="shrink-0" />}
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <h1
              ref={heading}
              tabIndex={-1}
              className="text-title font-bold tracking-tight text-balance break-words text-ink outline-none"
            >
              {title}
            </h1>
            {description && <p className="text-ui break-words text-ink-muted">{description}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
      </div>
    </div>
  );
}
