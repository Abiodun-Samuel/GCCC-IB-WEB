import { StatTileSkeleton } from '../StatTile/StatTile';

const GRID = 'grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4';

/**
 * A row of StatTiles (Nurvimo's stat band): one column on phones, two from
 * 640px, four from 1280px, with a caption such as "As of 5 minutes ago".
 * @param {{ label: string, caption?: React.ReactNode, children: React.ReactNode, ref?: React.Ref<HTMLElement> }} props
 *   `label` names the region; `ref` lets a page move focus to it (after "Try again").
 */
export function StatBand({ label, caption, children, ref }) {
  return (
    <section ref={ref} aria-label={label} tabIndex={-1} className="flex min-w-0 flex-col gap-3 outline-none">
      <dl className={GRID}>{children}</dl>
      <p className="min-h-[1lh] text-caption text-ink-muted">{caption}</p>
    </section>
  );
}

/**
 * The band's placeholder while its numbers load.
 * @param {{ count?: number }} props
 */
export function StatBandSkeleton({ count = 4 }) {
  return (
    <div aria-hidden="true" className="flex min-w-0 flex-col gap-3">
      <div className={GRID}>
        {Array.from({ length: count }, (_, i) => (
          <StatTileSkeleton key={i} />
        ))}
      </div>
      <span className="block h-3 w-32 animate-pulse rounded-control bg-skeleton" />
    </div>
  );
}
