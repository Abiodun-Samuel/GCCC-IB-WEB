import { ChevronRight } from 'lucide-react';
import { lazy, Suspense, useId } from 'react';
import { cn } from '@/lib/cn';
import { CONTROL_ROW, FOCUS_OUTLINE } from '../controlSize';
import { IconBadge } from '../IconBadge/IconBadge';
import { Skeleton } from '../Skeleton/Skeleton';
import { useChartColors } from './chartTheme';

// Chart.js loads with the first chart, never with the page itself.
const ChartCanvas = lazy(() => import('./ChartCanvas'));

// What the figure and its placeholder share, so one always has the other's shape.
const CARD = 'flex min-w-0 flex-col gap-3 rounded-control border border-line bg-surface p-4 sm:p-5';
const CAPTION = 'flex items-center gap-3 text-section font-semibold text-ink';
const chartBox = (horizontal) => (horizontal ? 'relative h-64' : 'relative h-56');
const NUMBERS_ROW = cn('flex items-center gap-1.5 text-ink-muted', CONTROL_ROW);

/**
 * A chart with its caption and its numbers (phase G). The chart loads after
 * the page, with a placeholder of its size; its numbers are always there as
 * a table under "Show the numbers", so nothing is read from colour or the
 * canvas alone. With no data, it says so instead.
 * @param {{
 *   title: string,
 *   summary: string,
 *   kind: 'line' | 'bar',
 *   labels: string[],
 *   series: { label: string, values: (number | null)[] }[],
 *   labelHeading?: string,
 *   horizontal?: boolean,
 *   empty: string,
 *   icon?: import('react').ComponentType<{ className?: string }>,
 * }} props `summary`: one sentence naming the chart's image; `labelHeading`: the table's first column; `empty`: what to say with no data; `icon`: the round icon by the caption (design A).
 */
export function ChartFigure({
  title,
  summary,
  kind,
  labels,
  series,
  labelHeading = '',
  horizontal = false,
  empty,
  icon,
}) {
  const titleId = useId();
  const colors = useChartColors();
  // Something to draw: any value at all, 0 included (a service nobody was marked at is still a point).
  const hasData = labels.length > 0 && series.some((one) => one.values.some((value) => value !== null));

  return (
    <figure aria-labelledby={titleId} className={CARD}>
      <figcaption id={titleId} data-chart-caption="" className={CAPTION}>
        {icon && <IconBadge icon={icon} shape="round" tone="brand" />}
        {title}
      </figcaption>
      {hasData ? (
        <>
          <div data-chart-box="" className={chartBox(horizontal)}>
            <Suspense fallback={<Skeleton data-skeleton-chart="" className="size-full" />}>
              <ChartCanvas
                kind={kind}
                labels={labels}
                series={series}
                horizontal={horizontal}
                summary={summary}
                colors={colors}
              />
            </Suspense>
          </div>
          <details className="group text-ui">
            {/* A flex summary loses the browser's marker, so it draws its own. */}
            <summary
              data-chart-numbers=""
              className={cn(
                NUMBERS_ROW,
                'w-fit list-none rounded-inner [&::-webkit-details-marker]:hidden',
                FOCUS_OUTLINE,
              )}
            >
              <ChevronRight
                className="size-4 transition-transform group-open:rotate-90 motion-reduce:transition-none"
                aria-hidden="true"
              />
              Show the numbers
            </summary>
            <div
              role="region"
              aria-label={`${title}: the numbers`}
              // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a wide table scrolls sideways on a phone, and Safari reaches a scrolling box from the keyboard only when it takes focus (WCAG 2.1.1; axe scrollable-region-focusable).
              tabIndex={0}
              // Scrolls sideways on purpose (the responsive check knows).
              data-scrolls=""
              className={cn('overflow-x-auto rounded-inner', FOCUS_OUTLINE)}
            >
              <table className="w-full text-left text-ui">
                <thead>
                  <tr className="border-b border-line">
                    <th scope="col" className="py-1.5 pr-3 font-medium text-ink-muted">
                      {labelHeading}
                    </th>
                    {series.map((one) => (
                      <th key={one.label} scope="col" className="py-1.5 pr-3 font-medium text-ink-muted">
                        {one.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {/* Labels can repeat (two people with one name), so rows go by position. */}
                  {labels.map((label, row) => (
                    <tr key={row} className="border-b border-line last:border-b-0">
                      <th scope="row" className="py-1.5 pr-3 font-normal text-ink">
                        {label}
                      </th>
                      {series.map((one) => (
                        <td key={one.label} className="py-1.5 pr-3 text-ink tabular-nums">
                          {one.values[row] ?? '–'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      ) : (
        <p className="text-ui text-ink-muted">{empty}</p>
      )}
    </figure>
  );
}

/**
 * A ChartFigure's placeholder while its numbers load, in the figure's shape:
 * its caption (known already, so shown), the chart's box and the numbers' row.
 * @param {{ title: string, horizontal?: boolean, icon?: import('react').ComponentType<{ className?: string }> }} props the figure's own `title`, `horizontal` and `icon`.
 */
export function ChartFigureSkeleton({ title, horizontal = false, icon }) {
  return (
    <div data-skeleton-chart-card="" aria-hidden="true" className={CARD}>
      <p data-chart-caption="" className={CAPTION}>
        {icon && <IconBadge icon={icon} shape="round" tone="brand" />}
        {title}
      </p>
      <Skeleton data-chart-box="" className={cn(chartBox(horizontal), 'w-full')} />
      <div data-chart-numbers="" className={NUMBERS_ROW}>
        <Skeleton className="h-4 w-32" />
      </div>
    </div>
  );
}
