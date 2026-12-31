import { useId } from 'react';
import { usePageHeading } from '@/hooks/usePageHeading';
import { cn } from '@/lib/cn';
import { BackLink } from '../BackLink/BackLink';
import { FeatureGlow } from '../FeatureGlow/FeatureGlow';
import { IconBadge } from '../IconBadge/IconBadge';
import { InfoRow } from '../InfoRow/InfoRow';
import { Skeleton } from '../Skeleton/Skeleton';

const STACK = 'flex flex-col gap-3';
const SHELL = 'relative isolate overflow-hidden rounded-control bg-feature p-5 text-on-feature sm:p-7';
const TOP = 'flex flex-wrap items-center gap-5';
// Grows beside the actions, at least 16rem before they wrap below; on a phone the picture sits above the title.
const WHO = 'flex min-w-0 grow basis-64 flex-col items-start gap-4 md:flex-row md:items-center md:gap-5';
// The title's column takes the rest of the row (the whole width on a phone), so a short title
// doesn't leave the line under it boxed to the title's width.
const TITLE_BOX = 'flex w-full min-w-0 flex-col gap-0.5 md:w-auto md:flex-1';
const TITLE = 'text-title font-bold tracking-tight text-balance wrap-break-word text-on-feature outline-none';
const SUBTITLE = 'text-caption text-on-feature-muted';
const LABELS = 'mt-2 flex flex-wrap gap-2';
const ACTIONS = 'flex flex-wrap gap-2 md:gap-2.5';
// Placeholders on the dark banner take its own tint, not the page's grey.
const ON_FEATURE = 'bg-on-feature/10';
// The facts take as many columns as there are (two from 360px), so none leaves an empty cell:
// three in two columns, the third takes the whole row. One column below 360px is grid-cols-1
// (minmax(0, 1fr)), so a long email wraps instead of widening it.
const COLUMNS = Object.freeze({
  1: '',
  2: 'min-[22.5rem]:grid-cols-2',
  3: 'min-[22.5rem]:grid-cols-2 min-[22.5rem]:[&>:last-child]:col-span-2 md:grid-cols-3 md:[&>:last-child]:col-span-1',
  4: 'min-[22.5rem]:grid-cols-2 md:grid-cols-4',
});
const factsGrid = (count) => cn('mt-5 grid grid-cols-1 gap-4 border-t border-on-feature/15 pt-5', COLUMNS[count]);

/** The picture beside the title: the page's own (a person's photo), else its icon as a round medallion. */
function Picture({ icon, media }) {
  if (media) return media;
  return icon ? <IconBadge icon={icon} shape="round" tone="feature" size="lg" /> : null;
}

/**
 * The top of a page about one thing (design A, owner 2026-12-22): a person, a
 * unit, an event, a message, a form response, a member's sign-in. On the dark
 * feature panel with its glow: the back link above it, the picture, the title
 * (the page's h1: it names the tab and takes focus on arrival), a line under
 * it, labels, the actions, then up to four facts. A region named by the title.
 * @param {{
 *   title: string,
 *   subtitle?: React.ReactNode,
 *   icon?: import('react').ComponentType<{ className?: string }>,
 *   media?: React.ReactNode,
 *   labels?: React.ReactNode,
 *   actions?: React.ReactNode,
 *   facts?: { key: string, icon: import('react').ComponentType<{ className?: string }>, term: string, value: React.ReactNode }[],
 *   back?: { to: string, label: string, state?: object },
 * }} props `media` takes the icon's place (a person's photo); `actions` are Buttons and Links in the
 *   `feature` / `feature-outline` variants, grouped as "Actions"; `facts`: one to four.
 */
export function PageBanner({ title, subtitle, icon, media, labels, actions, facts = [], back }) {
  const titleId = useId();
  const heading = usePageHeading(title);

  return (
    <div className={STACK}>
      {back && <BackLink {...back} />}
      <section aria-labelledby={titleId} className={SHELL}>
        <FeatureGlow />
        <div className={TOP}>
          <div className={WHO}>
            <Picture icon={icon} media={media} />
            <div className={TITLE_BOX}>
              <h1 id={titleId} ref={heading} tabIndex={-1} className={TITLE}>
                {title}
              </h1>
              {subtitle && <p className={SUBTITLE}>{subtitle}</p>}
              {labels && (
                <div data-banner-labels="" className={LABELS}>
                  {labels}
                </div>
              )}
            </div>
          </div>
          {actions && (
            <div data-banner-actions="" role="group" aria-label="Actions" className={ACTIONS}>
              {actions}
            </div>
          )}
        </div>
        {facts.length > 0 && (
          <dl className={factsGrid(facts.length)}>
            {facts.map((fact) => (
              <InfoRow key={fact.key} variant="feature" icon={fact.icon} term={fact.term}>
                {fact.value}
              </InfoRow>
            ))}
          </dl>
        )}
      </section>
    </div>
  );
}

/**
 * A PageBanner while its page loads, in its shape: the back link, the
 * picture, the h1 (a word for the page until its name is known), the line
 * under it, a pill per label, a block per button and the facts' terms (known
 * already) over placeholders for their values.
 * @param {{
 *   title: string,
 *   subtitle?: React.ReactNode,
 *   icon?: import('react').ComponentType<{ className?: string }>,
 *   media?: React.ReactNode,
 *   labels?: number,
 *   actions?: string[],
 *   facts?: { key: string, icon: import('react').ComponentType<{ className?: string }>, term: string }[],
 *   back?: { to: string, label: string, state?: object },
 * }} props `labels`: how many pills; `actions`: each button's width and place classes.
 */
export function PageBannerSkeleton({
  title,
  subtitle,
  icon,
  media,
  labels = 0,
  actions = [],
  facts = [],
  back,
}) {
  const titleId = useId();
  const heading = usePageHeading(title);

  return (
    <div className={STACK}>
      {back && <BackLink {...back} />}
      <section data-skeleton-banner="" aria-labelledby={titleId} className={SHELL}>
        <FeatureGlow />
        <div className={TOP}>
          <div className={WHO}>
            <Picture icon={icon} media={media} />
            <div className={TITLE_BOX}>
              <h1 id={titleId} ref={heading} tabIndex={-1} className={TITLE}>
                {title}
              </h1>
              {subtitle && <p className={SUBTITLE}>{subtitle}</p>}
              {labels > 0 && (
                <div data-banner-labels="" aria-hidden="true" className={LABELS}>
                  {Array.from({ length: labels }, (_, index) => (
                    <Skeleton key={index} className={cn('h-7 w-24 rounded-full', ON_FEATURE)} />
                  ))}
                </div>
              )}
            </div>
          </div>
          {actions.length > 0 && (
            <div data-banner-actions="" aria-hidden="true" className={ACTIONS}>
              {actions.map((place, index) => (
                <Skeleton key={index} control="md" className={cn(ON_FEATURE, place)} />
              ))}
            </div>
          )}
        </div>
        {facts.length > 0 && (
          <dl className={factsGrid(facts.length)}>
            {facts.map((fact) => (
              <InfoRow key={fact.key} variant="feature" icon={fact.icon} term={fact.term}>
                <div data-skeleton-value="" className="flex h-5 items-center">
                  <Skeleton className={cn('h-3.5 w-24 max-w-full', ON_FEATURE)} />
                </div>
              </InfoRow>
            ))}
          </dl>
        )}
      </section>
    </div>
  );
}
