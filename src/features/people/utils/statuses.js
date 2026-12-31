// The church's follow-up statuses (phase M, item 3): admins rename, describe
// and colour the journey's stages, and add, rename, reorder and retire the
// stop reasons. The app keeps the codes; these turn them into the church's
// words.
import { JOURNEY_LABELS, STOP_LABELS } from './labels';

const BUILT_IN_RULES = Object.freeze({
  just_visiting: { first_timers_only: true, back_around: false, declined: false, tells_leaders: false },
  currently_travelling: { first_timers_only: false, back_around: true, declined: false, tells_leaders: false },
  declined_follow_up: { first_timers_only: false, back_around: false, declined: true, tells_leaders: true },
});
const ORDINARY_RULES = Object.freeze({ first_timers_only: false, back_around: false, declined: false, tells_leaders: true });

/**
 * The statuses a new church starts with, in the API's shape: what the app
 * shows until the church's own arrive, so nothing flickers from codes to words.
 */
export const DEFAULT_STATUSES = Object.freeze({
  stages: Object.entries(JOURNEY_LABELS).map(([key, label]) => ({
    key,
    label,
    description: null,
    colour: key === 'fully_integrated' ? 'success' : 'brand',
  })),
  stop_reasons: Object.entries(STOP_LABELS).map(([key, label], position) => ({
    id: key,
    key,
    label,
    description: null,
    builtin: true,
    active: true,
    position,
    rules: BUILT_IN_RULES[key] ?? ORDINARY_RULES,
    can: { retire: key !== 'declined_follow_up' },
  })),
  colours: ['brand', 'success', 'warning', 'danger', 'neutral'],
});

/**
 * @typedef {{ key: string, label: string, description: string | null, colour: 'brand' | 'success' | 'warning' | 'danger' | 'neutral' }} JourneyStage
 * @typedef {{ first_timers_only: boolean, back_around: boolean, declined: boolean, tells_leaders: boolean }} StopRules
 * @typedef {{ id: string, key: string, label: string, description: string | null, builtin: boolean, active: boolean, position: number, rules: StopRules, can: { retire: boolean } }} StopReason
 * @typedef {{ stages: JourneyStage[], stop_reasons: StopReason[], colours: string[] }} FollowUpStatuses
 */

/**
 * The church's words for its statuses. A code the church doesn't have reads
 * as itself; a retired reason keeps its name, as people may still have it.
 * @param {FollowUpStatuses} statuses
 */
export function statusWords(statuses) {
  const stages = new Map(statuses.stages.map((stage) => [stage.key, stage]));
  const reasons = new Map(statuses.stop_reasons.map((reason) => [reason.key, reason]));

  return {
    /** @param {string} key a journey status */
    journey: (key) => stages.get(key)?.label ?? key,
    /** The badge tone the church chose for a stage. @param {string} key */
    journeyTone: (key) => stages.get(key)?.colour ?? 'brand',
    /** The stages as a filter's options, in the journey's order. */
    journeyOptions: statuses.stages.map(({ key, label }) => ({ value: key, label })),
    /** @param {string} key a stop status */
    stop: (key) => reasons.get(key)?.label ?? key,
    /** @param {string} key @returns {StopReason | null} */
    reason: (key) => reasons.get(key) ?? null,
    /** The reasons a follow-up may be stopped with, in the church's order. */
    stopReasons: statuses.stop_reasons.filter((reason) => reason.active),
  };
}

/**
 * What stopping someone's follow-up with a reason does, from its rules.
 * @param {StopRules} rules
 */
export function stopConsequences(rules) {
  if (rules.declined) {
    return 'They get no more emails, and the Follow-up leaders are told. Their follow-up can be resumed only if they agree to be contacted again.';
  }
  if (rules.back_around) {
    return 'Their follow-up pauses. Say when they’re back around and whoever has them is reminded that day.';
  }
  return rules.tells_leaders ? 'Their follow-up stops, and the Follow-up leaders are told.' : 'Their follow-up stops.';
}
