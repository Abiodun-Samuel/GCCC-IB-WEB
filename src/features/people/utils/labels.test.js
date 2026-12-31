import { describe, expect, test } from 'vitest';
import { JOURNEY_LABELS, SOURCE_LABELS, STOP_LABELS } from './labels';

describe('people labels', () => {
  test('names every journey status and stop status in the spec’s words, and every source', () => {
    expect(JOURNEY_LABELS).toEqual({
      not_contacted: 'Not contacted',
      contact_made: 'Contact made',
      invited_back: 'Invited back',
      second_timer: 'Second timer',
      third_timer: 'Third timer',
      fourth_timer: 'Fourth timer',
      fully_integrated: 'Fully integrated',
    });
    expect(STOP_LABELS).toEqual({
      just_visiting: 'Just visiting',
      currently_travelling: 'Currently travelling',
      moved_away: 'Moved away',
      joined_another_church: 'Joined another church',
      declined_follow_up: 'Declined follow-up',
      not_reachable: 'Not reachable',
    });
    expect(SOURCE_LABELS).toEqual({
      form: 'First-timer form',
      evangelism: 'Evangelism',
      outreach: 'Outreach',
      personal: 'Personal',
    });
  });
});
