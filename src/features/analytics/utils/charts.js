import { SOURCE_LABELS } from '@/features/people';
import { formatChurchDay, formatCount, plural } from '@/lib/format/format';

// The charts' data from the API's numbers (phase G): labels, series, and a
// one-sentence summary naming each chart's image. Pure, so each is tested alone.

/**
 * Each chart's caption, kind and table heading, shared by the figure and its
 * loading placeholder (horizontal bars are taller).
 */
export const FIGURES = Object.freeze({
  arrivals: { title: 'First timers added each week', kind: 'bar', labelHeading: 'Week to' },
  funnel: {
    title: 'First timers on the journey',
    kind: 'bar',
    horizontal: true,
    labelHeading: 'Reached at least',
  },
  sources: { title: 'How first timers came', kind: 'bar', horizontal: true, labelHeading: 'How they came' },
  visits: { title: 'Two-week visits', kind: 'bar', labelHeading: 'Visit' },
  load: { title: 'Who follows up how many', kind: 'bar', horizontal: true, labelHeading: 'Follow-up person' },
  units: { title: 'Unit sizes', kind: 'bar', horizontal: true, labelHeading: 'Unit' },
});

/**
 * A bar a week, named by the week's last day (phase O): the first timers added
 * that week. Nothing to chart when nobody was added.
 * @param {{ week_to: string, first_timers: number }[]} arrivals oldest first
 */
export function arrivalsChart(arrivals) {
  const added = arrivals.reduce((sum, row) => sum + row.first_timers, 0);
  if (added === 0) return { labels: [], series: [], summary: '' };
  const busiest = arrivals.reduce((most, row) => (row.first_timers > most.first_timers ? row : most));
  return {
    labels: arrivals.map((row) => formatChurchDay(row.week_to)),
    series: [{ label: 'First timers', values: arrivals.map((row) => row.first_timers) }],
    summary: `${plural(added, 'first timer', 'first timers')} added; the most, ${formatCount(busiest.first_timers)}, in the week to ${formatChurchDay(busiest.week_to)}.`,
  };
}

/**
 * @param {{ status: string, count: number }[]} funnel @param {number} cohort @param {number} integrated
 * @param {(status: string) => string} journeyLabel the church's name for a stage (phase M)
 */
export function funnelChart(funnel, cohort, integrated, journeyLabel) {
  if (cohort === 0) return { labels: [], series: [], summary: '' };
  return {
    labels: funnel.map((row) => journeyLabel(row.status)),
    series: [{ label: 'First timers', values: funnel.map((row) => row.count) }],
    summary: `${plural(cohort, 'first timer', 'first timers')} added; ${formatCount(integrated)} became members.`,
  };
}

/** @param {{ source: string | null, count: number }[]} sources */
export function sourcesChart(sources) {
  const label = (source) => (source ? (SOURCE_LABELS[source] ?? source) : 'Not recorded');
  return {
    labels: sources.map((row) => label(row.source)),
    series: [{ label: 'First timers', values: sources.map((row) => row.count) }],
    summary:
      sources.length === 0
        ? ''
        : `Most came by ${label(sources[0].source)} (${formatCount(sources[0].count)}).`,
  };
}

/** @param {{ due: number, on_time: number, late: number, not_done: number }} visits */
export function visitsChart(visits) {
  if (visits.due === 0) return { labels: [], series: [], summary: '' };
  return {
    labels: ['On time', 'Late', 'Not done'],
    series: [{ label: 'Visits', values: [visits.on_time, visits.late, visits.not_done] }],
    summary: `${formatCount(visits.on_time)} on time, ${formatCount(visits.late)} late, ${formatCount(visits.not_done)} not done.`,
  };
}

/** @param {{ name: string, people: number }[]} load */
export function loadChart(load) {
  return {
    labels: load.map((row) => row.name),
    series: [{ label: 'People', values: load.map((row) => row.people) }],
    summary: load.length === 0 ? '' : `${load[0].name} has the most: ${formatCount(load[0].people)}.`,
  };
}

/** The units a chart can show readably; the rest are on the Units page. */
export const UNITS_CHARTED = 12;

/** @param {{ name: string, members: number }[]} units the largest first */
export function unitsChart(units) {
  const shown = units.slice(0, UNITS_CHARTED);
  return {
    labels: shown.map((row) => row.name),
    series: [{ label: 'Members', values: shown.map((row) => row.members) }],
    summary:
      shown.length === 0
        ? ''
        : `${shown[0].name} is the largest: ${plural(shown[0].members, 'member', 'members')}.`,
  };
}

/** A share as a whole percentage, or null with nothing to share. */
export const percent = (part, whole) => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : null);
