import { cn } from '@/lib/cn';
import { IconBadge } from '../IconBadge/IconBadge';

/** Each tone's edge and icon (design A): blue on its way, green done, amber waiting, red stopped, grey quiet. */
const TONES = Object.freeze({
  info: { edge: 'border-l-info-solid', icon: 'primary' },
  success: { edge: 'border-l-success-solid', icon: 'success' },
  warning: { edge: 'border-l-warning-solid', icon: 'warning' },
  danger: { edge: 'border-l-danger-solid', icon: 'danger' },
  neutral: { edge: 'border-l-line-strong', icon: 'neutral' },
});
const SHELL = 'flex items-start gap-3.5 rounded-control border border-l-4 border-line bg-surface p-4 sm:p-5';
/** Words beside an action: at least 16rem before the action wraps below them (react.md). */
const ROW = 'flex flex-wrap items-center gap-x-4 gap-y-3';
const WORDS = 'flex min-w-0 grow basis-64 flex-col gap-1';

/**
 * How something on the page stands, as a strip with a coloured edge (design
 * A, first the Welcome strip on a person's page): an icon in the state's
 * tone, then a title and words, and an action beside them that wraps below
 * on a phone. With `label` it is a named part of the page (read when reached,
 * not on every refresh); without, a status message, an alert when it's
 * `danger`, as the Alert it stands in for. Never colour alone: the icon and
 * the words say the state.
 * @param {{
 *   tone?: 'info' | 'success' | 'warning' | 'danger' | 'neutral',
 *   icon: import('react').ComponentType<{ className?: string }>,
 *   title?: React.ReactNode,
 *   children?: React.ReactNode,
 *   action?: React.ReactNode,
 *   label?: string,
 *   className?: string,
 * }} props `children` are the words under `title`; alone, they are the strip's one line.
 */
export function StatusStrip({ tone = 'neutral', icon, title, children, action, label, className }) {
  const look = TONES[tone];
  const shell = cn(SHELL, look.edge, className);
  const content =
    title || action ? (
      <div className={ROW}>
        <div className={WORDS}>
          {title && <p className="text-ui font-semibold text-ink">{title}</p>}
          {children && <div className="text-ui text-ink-muted">{children}</div>}
        </div>
        {action}
      </div>
    ) : (
      <div className="text-ui text-ink">{children}</div>
    );
  const inner = (
    <>
      <IconBadge icon={icon} tone={look.icon} />
      <div className="flex min-w-0 flex-1 flex-col self-center">{content}</div>
    </>
  );

  if (label) {
    return (
      <section aria-label={label} className={shell}>
        {inner}
      </section>
    );
  }
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={shell}>
      {inner}
    </div>
  );
}
