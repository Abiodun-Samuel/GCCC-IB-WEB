// The words for activities (round 3A): how someone was reached and what
// happened. The API checks the same pairs (ActivityOutcome::allowedFor).

/** How someone was reached, or will be. */
export const ACTIVITY_KIND_LABELS = Object.freeze({
  call: 'Call',
  whatsapp: 'WhatsApp',
  visit: 'Visit',
  met_at_church: 'Met at church',
});

/** What happened, as a choice. */
export const OUTCOME_LABELS = Object.freeze({
  reached: 'Reached',
  no_answer: 'No answer',
  wrong_number: 'Wrong number',
  came_to_church: 'Came to church',
  message_sent: 'Message sent',
});

/** What happened, as the timeline writes it after "Call by Wale Bello:". */
export const OUTCOME_WORDS = Object.freeze({
  reached: 'reached',
  no_answer: 'no answer',
  wrong_number: 'wrong number',
  came_to_church: 'came to church',
  message_sent: 'message sent',
});

const ALLOWED = Object.freeze({
  call: ['reached', 'no_answer', 'wrong_number', 'came_to_church'],
  visit: ['reached', 'no_answer', 'wrong_number', 'came_to_church'],
  whatsapp: ['reached', 'no_answer', 'wrong_number', 'message_sent'],
  met_at_church: ['reached'],
});

/** Somebody reached them: the API's ActivityOutcome::counts(), which makes contact (phase C). */
const COUNTED = Object.freeze(['reached', 'came_to_church', 'message_sent']);

/** @param {string | undefined} outcome */
export const countsAsContact = (outcome) => COUNTED.includes(outcome);

export const KIND_OPTIONS = Object.entries(ACTIVITY_KIND_LABELS).map(([value, label]) => ({ value, label }));

/**
 * The outcomes that fit how they were reached, as radio options.
 * @param {string | undefined} kind
 */
export const outcomesFor = (kind) =>
  (ALLOWED[kind] ?? ALLOWED.call).map((value) => ({ value, label: OUTCOME_LABELS[value] }));
