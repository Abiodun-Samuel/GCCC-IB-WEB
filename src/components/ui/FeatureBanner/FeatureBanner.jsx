import { useId } from 'react';
import { FeatureGlow } from '../FeatureGlow/FeatureGlow';

/**
 * A dark banner at the top of a home page (Nurvimo's upsell banner, without
 * the photo): a small eyebrow, a title, a line and actions, on the feature
 * colour with a soft blue glow. A region named by its title.
 * @param {{
 *   icon: import('react').ComponentType<{ className?: string }>,
 *   eyebrow: string,
 *   title: string,
 *   description: React.ReactNode,
 *   actions?: React.ReactNode,
 * }} props use Button or Link with the `feature` / `feature-outline` variants for actions.
 */
export function FeatureBanner({ icon: Icon, eyebrow, title, description, actions }) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className="relative isolate overflow-hidden rounded-control bg-feature px-5 py-6 text-on-feature sm:px-8 sm:py-8"
    >
      <FeatureGlow />
      <div className="flex max-w-2xl flex-col gap-3">
        <p className="flex items-center gap-2 text-caption font-bold tracking-[0.08em] text-primary-300 uppercase">
          <Icon className="size-4 shrink-0" aria-hidden="true" />
          {eyebrow}
        </p>
        <h2 id={titleId} className="text-title font-bold tracking-tight">
          {title}
        </h2>
        <p className="text-ui text-on-feature-muted">{description}</p>
        {actions && <div className="mt-2 flex flex-wrap gap-3">{actions}</div>}
      </div>
    </section>
  );
}
