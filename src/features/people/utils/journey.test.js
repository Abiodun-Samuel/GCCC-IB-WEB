import { afterEach, describe, expect, test, vi } from 'vitest';
import { awaySince, canBeInvitedBack, visitState } from './journey';

describe('visitState (phase C)', () => {
  afterEach(() => vi.useRealTimers());

  test('a visit due today is still due; it’s overdue from the next church day', () => {
    // 23:30 on Sunday 20 December in Lagos is still the 20th there.
    vi.useFakeTimers({ now: new Date('2026-12-20T22:30:00Z'), toFake: ['Date'] });
    expect(visitState({ visit_due_on: '2026-12-20' }, 'Africa/Lagos')).toEqual({ state: 'due', on: '2026-12-20' });
    expect(visitState({ visit_due_on: '2026-12-19' }, 'Africa/Lagos')).toEqual({ state: 'overdue', on: '2026-12-19' });
  });

  test('a visit done wins, and no due day means none', () => {
    expect(visitState({ visit_due_on: null, visit_done_at: '2026-12-03T15:00:00Z' }, 'Africa/Lagos')).toEqual({
      state: 'done',
      on: '2026-12-03T15:00:00Z',
    });
    expect(visitState({ visit_due_on: null, visit_done_at: null }, 'Africa/Lagos')).toBeNull();
  });
});

describe('awaySince (phase P)', () => {
  afterEach(() => vi.useRealTimers());

  test('is the day they last came, once two full weeks have passed in the church’s time zone', () => {
    // 23:30 on Sunday 20 December in Lagos: two weeks since the 6th, not yet over.
    vi.useFakeTimers({ now: new Date('2026-12-20T22:30:00Z'), toFake: ['Date'] });
    const person = { membership: 'first_timer', stop_status: null, last_visit_on: '2026-12-06' };
    expect(awaySince(person, 'Africa/Lagos')).toBeNull();
    expect(awaySince({ ...person, last_visit_on: '2026-12-05' }, 'Africa/Lagos')).toBe('2026-12-05');
    vi.setSystemTime(new Date('2026-12-20T23:30:00Z'));
    expect(awaySince(person, 'Africa/Lagos')).toBe('2026-12-06');
  });

  test('is nothing for someone who never came, is stopped or is a member', () => {
    vi.useFakeTimers({ now: new Date('2026-12-20T09:00:00Z'), toFake: ['Date'] });
    const person = { membership: 'first_timer', stop_status: null, last_visit_on: '2026-11-01' };
    expect(awaySince({ ...person, last_visit_on: null }, 'Africa/Lagos')).toBeNull();
    expect(awaySince({ ...person, stop_status: 'moved_away' }, 'Africa/Lagos')).toBeNull();
    expect(awaySince({ ...person, membership: 'member' }, 'Africa/Lagos')).toBeNull();
  });
});

describe('canBeInvitedBack (phase C)', () => {
  test('only a first timer not yet invited back', () => {
    expect(canBeInvitedBack({ membership: 'first_timer', journey_status: 'not_contacted' })).toBe(true);
    expect(canBeInvitedBack({ membership: 'first_timer', journey_status: 'contact_made' })).toBe(true);
    expect(canBeInvitedBack({ membership: 'first_timer', journey_status: 'invited_back' })).toBe(false);
    expect(canBeInvitedBack({ membership: 'first_timer', journey_status: 'second_timer' })).toBe(false);
    expect(canBeInvitedBack({ membership: 'member', journey_status: null })).toBe(false);
  });
});
