import { describe, expect, test } from 'vitest';
import { aStopReason, someFollowUpStatuses } from '@/test/fixtures';
import { DEFAULT_STATUSES, statusWords, stopConsequences } from './statuses';

describe('statusWords (phase M)', () => {
  test('names stages and reasons with the church’s own words, and colours stages as chosen', () => {
    const words = statusWords(
      someFollowUpStatuses({
        stages: { contact_made: { label: 'Reached', colour: 'warning' } },
        reasons: [{ key: 'moved_away', label: 'Relocated' }],
      }),
    );

    expect(words.journey('contact_made')).toBe('Reached');
    expect(words.journeyTone('contact_made')).toBe('warning');
    expect(words.journey('not_contacted')).toBe('Not contacted');
    expect(words.stop('moved_away')).toBe('Relocated');
    expect(words.journeyOptions[1]).toEqual({ value: 'contact_made', label: 'Reached' });
  });

  test('offers only reasons in use, in the church’s order, but still names a retired one', () => {
    const custom = aStopReason({ position: 0 });
    const words = statusWords(
      someFollowUpStatuses({ reasons: [{ key: 'not_reachable', active: false, label: 'No answer' }, custom] }),
    );

    expect(words.stopReasons.map((reason) => reason.key)).not.toContain('not_reachable');
    expect(words.stopReasons.map((reason) => reason.key)).toContain(custom.key);
    expect(words.stop('not_reachable')).toBe('No answer');
    expect(words.reason(custom.key)).toEqual(custom);
  });

  test('falls back to the code for a status it doesn’t know', () => {
    const words = statusWords(someFollowUpStatuses());
    expect(words.journey('somewhere_new')).toBe('somewhere_new');
    expect(words.stop('custom_unknown')).toBe('custom_unknown');
    expect(words.reason('custom_unknown')).toBeNull();
  });

  test('the defaults, used until the church’s statuses load, say what a new church starts with', () => {
    const seeded = statusWords(someFollowUpStatuses());
    const fallback = statusWords(DEFAULT_STATUSES);

    expect(fallback.journeyOptions).toEqual(seeded.journeyOptions);
    for (const { value } of seeded.journeyOptions) expect(fallback.journeyTone(value)).toBe(seeded.journeyTone(value));
    expect(fallback.stopReasons.map(({ key, label, rules }) => ({ key, label, rules }))).toEqual(
      seeded.stopReasons.map(({ key, label, rules }) => ({ key, label, rules })),
    );
  });
});

describe('stopConsequences (phase M)', () => {
  const rules = (overrides) => ({ first_timers_only: false, back_around: false, declined: false, tells_leaders: true, ...overrides });

  test('says what each kind of reason does', () => {
    expect(stopConsequences(rules({ declined: true }))).toMatch(/no more emails/);
    expect(stopConsequences(rules({ back_around: true, tells_leaders: false }))).toMatch(/pauses/);
    expect(stopConsequences(rules())).toBe('Their follow-up stops, and the Follow-up leaders are told.');
    expect(stopConsequences(rules({ tells_leaders: false }))).toBe('Their follow-up stops.');
  });
});
