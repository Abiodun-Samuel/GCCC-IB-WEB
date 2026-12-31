// How the follow-up statuses page names a stage's colour and a reason's rules (phase M).

/** The badge tones a stage may take, by the colour people see. */
export const COLOUR_WORDS = Object.freeze({
  brand: 'Blue',
  success: 'Green',
  warning: 'Amber',
  danger: 'Red',
  neutral: 'Grey',
});

/**
 * What a reason's rules do, a short phrase each, in the order they matter.
 * @param {{ first_timers_only: boolean, back_around: boolean, declined: boolean, tells_leaders: boolean }} rules
 * @returns {string[]}
 */
export function ruleWords(rules) {
  return [
    rules.first_timers_only && 'First timers only',
    rules.back_around && 'Pauses until they’re back',
    rules.declined && 'Stops all contact',
    rules.tells_leaders && 'Tells the Follow-up leaders',
  ].filter(Boolean);
}
