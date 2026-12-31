import { useId } from 'react';
import { cn } from '@/lib/cn';
import { IconBadge } from '../IconBadge/IconBadge';

const TONES = {
  light: 'border border-line bg-surface text-ink',
  feature: 'relative isolate overflow-hidden bg-feature text-on-feature',
};

/**
 * A titled block on a home page (Nurvimo's home panel) or a person's page: a
 * round icon, a title and description, an optional link or button at the end
 * of the header, the content and an optional footer. `feature` is the dark panel with the soft
 * blue glow, for what needs attention.
 * @param {{
 *   icon: import('react').ComponentType<{ className?: string }>,
 *   title: React.ReactNode,
 *   description?: React.ReactNode,
 *   aside?: React.ReactNode,
 *   footer?: React.ReactNode,
 *   tone?: 'light' | 'feature',
 *   children?: React.ReactNode,
 *   className?: string,
 * }} props `title`: words, or a `Skeleton as="span"` while what it names loads;
 *   `className`: merged onto the region (a sticky preview, a grid span).
 */
export function Panel({ icon, title, description, aside, footer, tone = 'light', children, className }) {
  const titleId = useId();
  const feature = tone === 'feature';

  return (
    <section
      aria-labelledby={titleId}
      className={cn('flex min-w-0 flex-col gap-4 rounded-control p-4 sm:p-5', TONES[tone], className)}
    >
      {feature && (
        <span
          data-glow
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(55%_75%_at_100%_0%,rgb(17_155_214/0.22),transparent_70%)]"
        />
      )}
      {/* Words beside the aside keep 16rem before it wraps below them (react.md); a title alone never squeezes. */}
      <div className="flex min-w-0 flex-wrap items-start gap-3">
        {/* The one round title icon (design A); phones keep the room for the words. */}
        <IconBadge
          icon={icon}
          shape="round"
          tone={feature ? 'feature' : 'brand'}
          className="hidden sm:inline-flex"
        />
        <div
          className={cn(
            'flex min-w-0 flex-col gap-1 sm:min-h-9 sm:justify-center',
            description ? 'grow basis-64' : 'flex-1',
          )}
        >
          <h2 id={titleId} className="text-ui font-semibold">
            {title}
          </h2>
          {description && (
            <p className={cn('text-ui', feature ? 'text-on-feature-muted' : 'text-ink-muted')}>
              {description}
            </p>
          )}
        </div>
        {aside && <div className="flex shrink-0 items-center">{aside}</div>}
      </div>
      {children && <div className="flex min-w-0 flex-col">{children}</div>}
      {footer && <div className="mt-auto flex min-w-0 pt-1">{footer}</div>}
    </section>
  );
}
