import { describe, expect, test } from 'vitest';
import { aPerson, aVisit } from '@/test/fixtures';
import { earliestNextVisit, formVisitOn, MEMBER_AT_VISIT, nextVisitMakesMember, visitsSoFar } from './visits';

describe('a first timer’s visits (phase O)', () => {
  test('the fifth visit makes a member', () => {
    expect(MEMBER_AT_VISIT).toBe(5);
  });

  test('visits so far: the count, or what their status says when that is more', () => {
    expect(visitsSoFar(aPerson())).toBe(0);
    expect(visitsSoFar(aPerson({ visit_count: 2, journey_status: 'second_timer' }))).toBe(2);
    expect(visitsSoFar(aPerson({ visit_count: 1, journey_status: 'third_timer' }))).toBe(3);
  });

  test('the next visit makes a member when it is the fifth, counting a first visit not yet recorded as the first', () => {
    expect(
      nextVisitMakesMember(
        aPerson({ first_visit_on: '2026-11-01', visit_count: 4, journey_status: 'fourth_timer' }),
      ),
    ).toBe(true);
    expect(
      nextVisitMakesMember(
        aPerson({ first_visit_on: '2026-11-01', visit_count: 3, journey_status: 'third_timer' }),
      ),
    ).toBe(false);
    // No first visit yet: the next one is their first, whatever their status says.
    expect(nextVisitMakesMember(aPerson({ first_visit_on: null, journey_status: 'fourth_timer' }))).toBe(
      false,
    );
  });

  test('the form’s visit is their first when no visit recorded by hand is on its day', () => {
    expect(formVisitOn(aPerson({ first_visit_on: '2026-12-06', visits: [] }))).toBe('2026-12-06');
    expect(
      formVisitOn(
        aPerson({ first_visit_on: '2026-12-06', visits: [aVisit({ held_on: '2026-12-06', first: true })] }),
      ),
    ).toBeNull();
    expect(formVisitOn(aPerson({ first_visit_on: null }))).toBeNull();
  });

  test('a visit after the form’s can’t be on or before its day', () => {
    expect(earliestNextVisit(aPerson({ first_visit_on: '2026-12-06', visits: [] }))).toBe('2026-12-07');
    expect(
      earliestNextVisit(
        aPerson({ first_visit_on: '2026-12-06', visits: [aVisit({ held_on: '2026-12-06' })] }),
      ),
    ).toBeUndefined();
  });
});
