import {
  CalendarCheck,
  CalendarPlus,
  Clock,
  Footprints,
  Route,
  Signpost,
  Sprout,
  UserCheck,
  UserRoundCheck,
  UsersRound,
} from 'lucide-react';
import { useState } from 'react';
import { ChartFigure, ChartFigureSkeleton } from '@/components/ui/ChartFigure/ChartFigure';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { Select } from '@/components/ui/Select/Select';
import { Spinner } from '@/components/ui/Spinner/Spinner';
import { StatBand, StatBandSkeleton } from '@/components/ui/StatBand/StatBand';
import { StatTile } from '@/components/ui/StatTile/StatTile';
import { useStatusWords } from '@/features/people';
import { couldNotLoad } from '@/lib/api/queries';
import { formatDay, formatCount, plural } from '@/lib/format/format';
import { DEFAULT_WEEKS, PERIODS, useAnalytics } from '../api/useAnalytics';
import { CONTROL_SQUARE } from '@/components/ui/controlSize';
import {
  arrivalsChart,
  FIGURES,
  funnelChart,
  loadChart,
  percent,
  sourcesChart,
  unitsChart,
  visitsChart,
} from '../utils/charts';

const PERIOD_OPTIONS = PERIODS.map((weeks) => ({ value: String(weeks), label: `Last ${weeks} weeks` }));
const NONE_YET = 'None yet';
/** Each chart's round icon by its caption (design A); FIGURES has the rest, shared with Home's Trends. */
const ICONS = Object.freeze({
  arrivals: CalendarPlus,
  funnel: Route,
  sources: Signpost,
  visits: Footprints,
  load: UserRoundCheck,
  units: UsersRound,
});
const NO_FIRST_TIMERS = 'No first timers were added in these weeks.';

/** The median time to first contact: minutes under an hour, else whole hours. */
function firstContactTime(hours) {
  if (hours === null) return NONE_YET;
  return hours < 1 ? `${formatCount(Math.round(hours * 60))} min` : `${formatCount(Math.round(hours))} h`;
}

/** The period's four headline numbers. */
function Stats({ data }) {
  const visitsOnTime = percent(data.visits.on_time, data.visits.due);
  const integration = data.integration_rate === null ? null : `${Math.round(data.integration_rate * 100)}%`;
  const median = data.first_contact.median_hours;

  return (
    <StatBand label="The period at a glance" caption={`${formatDay(data.from)} to ${formatDay(data.to)}`}>
      <StatTile
        icon={Sprout}
        tone="success"
        label="New first timers"
        value={data.cohort}
        hint="Added in these weeks"
      />
      <StatTile
        icon={UserCheck}
        label="Became members"
        value={integration ?? NONE_YET}
        hint="Of these first timers"
        foot={`${plural(data.integrated, 'member', 'members')} so far`}
      />
      <StatTile
        icon={Clock}
        label="Time to first contact"
        value={firstContactTime(median)}
        hint="Typical time after they’re added"
        foot={`${formatCount(data.first_contact.within_48h)} within 48 hours, ${formatCount(data.first_contact.not_yet)} not yet`}
      />
      <StatTile
        icon={CalendarCheck}
        label="Two-week visits on time"
        value={visitsOnTime ?? NONE_YET}
        hint="Of visits that fell due"
        foot={`${formatCount(data.visits.late)} late, ${formatCount(data.visits.not_done)} not done`}
      />
    </StatBand>
  );
}

/** The charts, each with its numbers. */
function Charts({ data }) {
  const words = useStatusWords();
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <ChartFigure
        {...FIGURES.arrivals}
        icon={ICONS.arrivals}
        {...arrivalsChart(data.arrivals)}
        empty={NO_FIRST_TIMERS}
      />
      <ChartFigure
        {...FIGURES.funnel}
        icon={ICONS.funnel}
        {...funnelChart(data.funnel, data.cohort, data.integrated, words.journey)}
        empty={NO_FIRST_TIMERS}
      />
      <ChartFigure
        {...FIGURES.sources}
        icon={ICONS.sources}
        {...sourcesChart(data.sources)}
        empty={NO_FIRST_TIMERS}
      />
      <ChartFigure
        {...FIGURES.visits}
        icon={ICONS.visits}
        {...visitsChart(data.visits)}
        empty="No two-week visits fell due in these weeks."
      />
      <ChartFigure
        {...FIGURES.load}
        icon={ICONS.load}
        {...loadChart(data.load)}
        empty="Nobody follows people up yet."
      />
      <ChartFigure
        {...FIGURES.units}
        icon={ICONS.units}
        {...unitsChart(data.units)}
        empty="No units have members yet."
      />
    </div>
  );
}

/**
 * The charts and stats (phase G, spec 12), for admins and Follow-up
 * leaders: over the last 4, 12, 26 or 52 weeks, first timers added each week,
 * how far they've come, integration, first contact, two-week visits, how
 * people came, follow-up load and unit sizes. Attendance has its own
 * statistics (phase O).
 */
export function AnalyticsPage() {
  const [weeks, setWeeks] = useState(DEFAULT_WEEKS);
  const analytics = useAnalytics(weeks);

  let body;
  if (analytics.isPending)
    body = (
      <>
        <StatBandSkeleton count={4} />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {Object.entries(FIGURES).map(([key, figure]) => (
            <ChartFigureSkeleton
              key={key}
              title={figure.title}
              horizontal={figure.horizontal}
              icon={ICONS[key]}
            />
          ))}
        </div>
      </>
    );
  else if (couldNotLoad(analytics))
    body = <ErrorState error={analytics.error} onRetry={() => analytics.refetch()} />;
  else
    body = (
      // The last period's numbers stay while the next one's load.
      <div aria-busy={analytics.isPlaceholderData} className="flex flex-col gap-8">
        <Stats data={analytics.data} />
        <Charts data={analytics.data} />
      </div>
    );

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Analytics"
        description="How first timers are being followed up, week by week."
        actions={
          <div className="flex items-end gap-3">
            {/* Room kept for the spinner, so the picker doesn't move when it shows. */}
            <span className={`flex items-center justify-center ${CONTROL_SQUARE}`}>
              {analytics.isPlaceholderData && <Spinner label={`Loading the last ${weeks} weeks`} />}
            </span>
            <Select
              label="Period"
              options={PERIOD_OPTIONS}
              value={String(weeks)}
              onChange={(value) => setWeeks(Number(value))}
              className="w-48"
            />
          </div>
        }
      />
      {body}
    </div>
  );
}
