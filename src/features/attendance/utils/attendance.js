import { formatChurchDay, formatCount } from '@/lib/format/format';

// Attendance's people, days and statistics (phase O). Pure, so each is tested alone.

/** Who came in person, in the order they're shown and entered. */
export const GROUPS = Object.freeze([
  { key: 'men', label: 'Men', color: 'bg-chart-1' },
  { key: 'women', label: 'Women', color: 'bg-chart-2' },
  { key: 'children', label: 'Children', color: 'bg-chart-3' },
]);

/** Men, women and children added up, empty ones as 0. */
export const inPersonOf = (numbers) => GROUPS.reduce((sum, { key }) => sum + (numbers[key] ?? 0), 0);

/** An online service: only how many joined online. */
export const isOnline = (attendance) => attendance.service.mode === 'online';

/**
 * Attendance in days, newest first, as the list shows it.
 * @param {{ held_on: string }[]} list newest day first
 * @returns {{ day: string, list: object[] }[]}
 */
export function byDay(list) {
  const days = [];
  for (const attendance of list) {
    if (days.at(-1)?.day !== attendance.held_on) days.push({ day: attendance.held_on, list: [] });
    days.at(-1).list.push(attendance);
  }
  return days;
}

/** A share as a whole percentage of a whole, 0 with nothing to share. */
export const shareOf = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

/** A change against before, as a whole percentage: "Up 13%", "Down 4%", "The same"; null with nothing to compare. */
export function changeShort(change) {
  if (change === null) return null;
  const points = Math.round(change * 100);
  if (points === 0) return 'The same';
  return `${points > 0 ? 'Up' : 'Down'} ${Math.abs(points)}%`;
}

/** The average's change against the same number of weeks before, in words. */
export function changeWords(change, weeks) {
  const short = changeShort(change);
  if (short === null) return 'Nothing to compare with yet';
  return short === 'The same'
    ? `The same as the ${weeks} weeks before`
    : `${short} on the ${weeks} weeks before`;
}

const MONTH = new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });

/** "Dec 2026" for '2026-12'. */
export const monthLabel = (month) => MONTH.format(new Date(`${month}-01T00:00:00Z`));

/** A number of people, whole: averages are kept to a decimal by the API but read as people. */
export const people = (value) => (value === null ? null : formatCount(Math.round(value)));

/** How a series of dated values reads: "420 on Sun 29 Nov", or first to last for more. */
const datedWords = (points) =>
  points.length <= 2
    ? points.map(([date, value]) => `${formatCount(value)} on ${formatChurchDay(date)}`).join(', ')
    : `from ${formatCount(points[0][1])} on ${formatChurchDay(points[0][0])} to ${formatCount(points.at(-1)[1])} on ${formatChurchDay(points.at(-1)[0])}, ${points.length} in all`;

/** The most services drawn as their own line; past it, the rest share one ("Other services"). */
export const SERVICES_DRAWN = 4;
const OTHER_SERVICES = 'Other services';

/**
 * Everyone at each service by date, a line per service. Services go in the
 * order they were made (their IDs), so a service keeps its colour whatever
 * the period; past SERVICES_DRAWN, the newest share "Other services".
 * @param {{ service_id: string, service: string, held_on: string, total: number }[]} trend
 */
export function trendChart(trend) {
  const dates = [...new Set(trend.map((row) => row.held_on))].sort();
  const ids = [...new Set(trend.map((row) => row.service_id))].sort();
  const drawn = ids.length > SERVICES_DRAWN ? ids.slice(0, SERVICES_DRAWN - 1) : ids;
  const lineOf = (row) => (drawn.includes(row.service_id) ? row.service : OTHER_SERVICES);
  const lines = [
    ...drawn.map((id) => trend.find((row) => row.service_id === id).service),
    ...(drawn.length < ids.length ? [OTHER_SERVICES] : []),
  ];
  const series = lines.map((line) => ({
    label: line,
    values: dates.map((date) => {
      const rows = trend.filter((row) => lineOf(row) === line && row.held_on === date);
      return rows.length === 0 ? null : rows.reduce((sum, row) => sum + row.total, 0);
    }),
  }));
  const summary = series
    .map(
      (one) =>
        `${one.label}: ${datedWords(dates.map((date, index) => [date, one.values[index]]).filter(([, value]) => value !== null))}`,
    )
    .join('; ');
  return { labels: dates.map(formatChurchDay), series, summary: series.length === 0 ? '' : `${summary}.` };
}

/** @param {{ month: string, average: number | null }[]} byMonth */
export function monthChart(byMonth) {
  const values = byMonth.map((row) => (row.average === null ? null : Math.round(row.average)));
  const words = byMonth
    .map((row, index) => [monthLabel(row.month), values[index]])
    .filter(([, value]) => value !== null)
    .map(([month, value]) => `${formatCount(value)} in ${month}`)
    .join(', ');
  return {
    labels: byMonth.map((row) => monthLabel(row.month)),
    series: [{ label: 'Average per service', values }],
    summary: words ? `Average per service: ${words}.` : '',
  };
}
