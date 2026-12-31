import { TrendingUp } from 'lucide-react';
import { ChartFigure, ChartFigureSkeleton } from '@/components/ui/ChartFigure/ChartFigure';
import { CompactStats, CompactStatsSkeleton } from '@/components/ui/CompactStats/CompactStats';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { Panel } from '@/components/ui/Panel/Panel';
import { arrivalsChart, DEFAULT_WEEKS, FIGURES, percent, useAnalytics } from '@/features/analytics';
import { couldNotLoad } from '@/lib/api/queries';
import { formatCount } from '@/lib/format/format';

const GRID = 'grid-cols-1 sm:grid-cols-3';

/**
 * The last 12 weeks on the Home of admins and Follow-up leaders (phase G):
 * first timers in, integration rate, two-week visits on time, and the first
 * timers added each week (phase O), with Analytics for the rest.
 */
export function TrendsPanel() {
  const analytics = useAnalytics(DEFAULT_WEEKS);

  let body;
  if (analytics.isPending)
    body = (
      <div aria-hidden="true" className="flex flex-col gap-4">
        <CompactStatsSkeleton count={3} className={GRID} />
        <ChartFigureSkeleton title={FIGURES.arrivals.title} />
      </div>
    );
  else if (couldNotLoad(analytics))
    body = <ErrorState error={analytics.error} onRetry={() => analytics.refetch()} />;
  else {
    const { data } = analytics;
    const stats = [
      ['New first timers', formatCount(data.cohort)],
      [
        'Became members',
        data.integration_rate === null ? 'None yet' : `${Math.round(data.integration_rate * 100)}%`,
      ],
      ['Two-week visits on time', percent(data.visits.on_time, data.visits.due) ?? 'None yet'],
    ];
    body = (
      <div className="flex flex-col gap-4">
        <CompactStats
          label={`The last ${DEFAULT_WEEKS} weeks`}
          className={GRID}
          stats={stats.map(([label, value]) => ({ label, value }))}
        />
        <ChartFigure
          {...FIGURES.arrivals}
          {...arrivalsChart(data.arrivals)}
          empty="No first timers were added in these weeks."
        />
      </div>
    );
  }

  return (
    <Panel
      icon={TrendingUp}
      title="Trends"
      description={`The last ${DEFAULT_WEEKS} weeks.`}
      aside={
        <Link to="/dashboard/analytics" className="text-ui">
          Open Analytics
        </Link>
      }
    >
      {body}
    </Panel>
  );
}
