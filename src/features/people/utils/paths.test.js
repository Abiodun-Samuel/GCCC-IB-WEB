import { describe, expect, test } from 'vitest';
import { FIRST_TIMERS_PATH, isListOf, MEMBERS_PATH, personPath } from './paths';

describe('a person’s address (phase O)', () => {
  test('a first timer’s page is under First timers, a member’s under Members', () => {
    expect(FIRST_TIMERS_PATH).toBe('/dashboard/first-timers');
    expect(MEMBERS_PATH).toBe('/dashboard/members');
    expect(personPath({ id: 'P1', membership: 'first_timer' })).toBe('/dashboard/first-timers/P1');
    expect(personPath({ id: 'P2', membership: 'member' })).toBe('/dashboard/members/P2');
  });

  test('isListOf says whether an address is one of a list’s, so a back link returns there', () => {
    expect(isListOf(MEMBERS_PATH, '/dashboard/members?glory_team=yes')).toBe(true);
    expect(isListOf(MEMBERS_PATH, '/dashboard/members/P2')).toBe(false);
    expect(isListOf(FIRST_TIMERS_PATH, '/dashboard/first-timers')).toBe(true);
    expect(isListOf(FIRST_TIMERS_PATH, '/dashboard/members')).toBe(false);
    expect(isListOf(FIRST_TIMERS_PATH, undefined)).toBe(false);
  });
});
