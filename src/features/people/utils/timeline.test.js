import { BellRing, Cake, Mail, MailCheck, MailX, MessageCircle } from 'lucide-react';
import { describe, expect, test } from 'vitest';
import { aStopReason, aTimelineEntry, someFollowUpStatuses } from '@/test/fixtures';
import { statusWords } from './statuses';
import { describeEntry } from './timeline';
import { lookOf } from './timelineLooks';

const tunde = { id: 'U1', name: 'Tunde Adebayo' };
const bisi = { id: 'U2', name: 'Bisi Ade' };
const chidi = { id: 'U3', name: 'Chidi Eze' };

describe('describeEntry', () => {
  test('an addition by the person who has them', () => {
    expect(
      describeEntry(
        aTimelineEntry({ actor: tunde, details: { source: 'evangelism', entered: 'hand', assigned_to: tunde } }),
      ),
    ).toBe('Added by Tunde Adebayo (evangelism).');
  });

  test('a member added or uploaded, as the API says it (phase B)', () => {
    expect(
      describeEntry(aTimelineEntry({ actor: tunde, details: { membership: 'member', source: null, entered: 'hand', assigned_to: null } })),
    ).toBe('Added by Tunde Adebayo as a member.');
    expect(
      describeEntry(aTimelineEntry({ actor: tunde, details: { membership: 'member', source: null, entered: 'upload', assigned_to: bisi } })),
    ).toBe('Uploaded by Tunde Adebayo as a member and assigned to Bisi Ade.');
  });

  test('an addition assigned to someone else', () => {
    expect(
      describeEntry(
        aTimelineEntry({ actor: tunde, details: { source: 'personal', entered: 'hand', assigned_to: bisi } }),
      ),
    ).toBe('Added by Tunde Adebayo (personal) and assigned to Bisi Ade.');
  });

  test('a reassignment', () => {
    expect(
      describeEntry(
        aTimelineEntry({
          kind: 'assigned',
          actor: chidi,
          details: { from: tunde, to: bisi, reason: 'reassigned' },
        }),
      ),
    ).toBe('Reassigned from Tunde Adebayo to Bisi Ade by Chidi Eze.');
  });

  test('a reminder to whoever follows them up', () => {
    expect(describeEntry(aTimelineEntry({ kind: 'reminder_sent', actor: bisi, details: { to: tunde }, note: 'Before Sunday' }))).toBe(
      'Bisi Ade reminded Tunde Adebayo to follow them up.',
    );
    expect(lookOf('reminder_sent').icon).toBe(BellRing);
  });

  test('a handover when an account was deactivated', () => {
    expect(
      describeEntry(
        aTimelineEntry({
          kind: 'assigned',
          actor: null,
          details: { from: tunde, to: bisi, reason: 'account_deactivated' },
        }),
      ),
    ).toBe('Handed from Tunde Adebayo to Bisi Ade when Tunde Adebayo’s account was deactivated.');
  });

  test('a details change names one field', () => {
    expect(
      describeEntry(
        aTimelineEntry({ kind: 'details_updated', actor: tunde, details: { fields: ['whatsapp'] } }),
      ),
    ).toBe('Tunde Adebayo updated WhatsApp.');
  });

  test('joins three fields as "phone, area and gender"', () => {
    expect(
      describeEntry(
        aTimelineEntry({
          kind: 'details_updated',
          actor: tunde,
          details: { fields: ['phone', 'area', 'gender'] },
        }),
      ),
    ).toBe('Tunde Adebayo updated phone, area and gender.');
  });

  test('stopping, with a back-around day for someone travelling (phase C)', () => {
    expect(
      describeEntry(aTimelineEntry({ kind: 'stopped', actor: tunde, details: { status: 'declined_follow_up', back_around_on: null } })),
    ).toBe('Tunde Adebayo marked them “Declined follow-up”.');
    expect(
      describeEntry(aTimelineEntry({ kind: 'stopped', actor: tunde, details: { status: 'currently_travelling', back_around_on: '2027-01-10' } })),
    ).toBe('Tunde Adebayo marked them “Currently travelling”, back around 10 Jan 2027.');
  });

  test('resuming, with and without their agreeing again (phase C)', () => {
    expect(
      describeEntry(aTimelineEntry({ kind: 'resumed', actor: chidi, details: { status: 'declined_follow_up', consent_again: true } })),
    ).toBe('Chidi Eze resumed their follow-up, and they agreed to be contacted again.');
    expect(
      describeEntry(aTimelineEntry({ kind: 'resumed', actor: chidi, details: { status: 'not_reachable', consent_again: false } })),
    ).toBe('Chidi Eze resumed their follow-up.');
    expect(
      describeEntry(aTimelineEntry({ kind: 'resumed', actor: chidi, details: { status: 'just_visiting', consent_again: false, by_integration: true } })),
    ).toBe('Their follow-up resumed when they became a member (they were Just visiting).');
  });

  test('a first timer at a service, and a member at their fifth visit (phase D)', () => {
    const visited = (details) => describeEntry(aTimelineEntry({ kind: 'visited', actor: null, details: { service: 'Sunday service', held_on: '2026-12-06', journey_status: null, first: false, ...details } }));
    expect(visited({ journey_status: 'second_timer' })).toBe('Came to Sunday service on 6 Dec 2026: now a Second timer.');
    expect(visited({ first: true })).toBe('Came to Sunday service on 6 Dec 2026: their first visit.');
    expect(visited({})).toBe('Came to Sunday service on 6 Dec 2026.');
    expect(describeEntry(aTimelineEntry({ kind: 'integrated', actor: null, details: { by_hand: false, at_fifth_visit: true } }))).toBe(
      'Became a member at their fifth visit.',
    );
    expect(lookOf('visited').tone).toBe('success');
  });

  test('integration, the end of follow-up, and inviting back (phase C)', () => {
    expect(describeEntry(aTimelineEntry({ kind: 'integrated', actor: chidi, details: { by_hand: true } }))).toBe(
      'Chidi Eze made them a member.',
    );
    expect(describeEntry(aTimelineEntry({ kind: 'follow_up_ended', actor: null, details: { from: null } }))).toBe(
      'Their follow-up ended, 8 weeks after they became a member.',
    );
    expect(
      describeEntry(
        aTimelineEntry({ kind: 'contact', actor: chidi, details: { kind: 'call', outcome: 'reached', invited_back: true } }),
      ),
    ).toBe('Call by Chidi Eze: reached, and invited them back.');
    expect(
      describeEntry(
        aTimelineEntry({ kind: 'contact', actor: chidi, details: { kind: 'met_at_church', outcome: 'reached', invited_back: true } }),
      ),
    ).toBe('Met at church by Chidi Eze, and invited them back.');
    expect(lookOf('integrated').tone).toBe('success');
    expect(lookOf('follow_up_ended')).not.toEqual(lookOf('something_new'));
  });

  test('says "Someone" when no staff account acted', () => {
    expect(
      describeEntry(aTimelineEntry({ kind: 'stopped', actor: null, details: { status: 'moved_away', back_around_on: null } })),
    ).toBe('Someone marked them “Moved away”.');
  });
});

describe('describeEntry for the ways people come in', () => {
  test('a first timer from the form, assigned to someone', () => {
    expect(
      describeEntry(
        aTimelineEntry({
          actor: null,
          details: { source: 'form', entered: null, assigned_to: bisi, consent_method: 'form' },
        }),
      ),
    ).toBe('Came in through the first-timer form and was assigned to Bisi Ade.');
  });

  test('a first timer from the form that nobody could take', () => {
    expect(
      describeEntry(
        aTimelineEntry({
          actor: null,
          details: { source: 'form', entered: null, assigned_to: null, consent_method: 'form' },
        }),
      ),
    ).toBe('Came in through the first-timer form; nobody could take them yet.');
  });

  test('an upload', () => {
    expect(
      describeEntry(
        aTimelineEntry({
          actor: tunde,
          details: { source: 'outreach', entered: 'upload', assigned_to: bisi, consent_method: 'upload' },
        }),
      ),
    ).toBe('Uploaded by Tunde Adebayo (outreach) and assigned to Bisi Ade.');
  });

  test('a repeat visit', () => {
    expect(
      describeEntry(
        aTimelineEntry({ kind: 'visited_again', actor: null, details: { visited_on: '2026-12-06' } }),
      ),
    ).toBe('Visited again on 6 Dec 2026.');
  });

  test('someone who had nobody being assigned', () => {
    expect(
      describeEntry(
        aTimelineEntry({
          kind: 'assigned',
          actor: chidi,
          details: { from: null, to: bisi, reason: 'reassigned' },
        }),
      ),
    ).toBe('Assigned to Bisi Ade by Chidi Eze.');
  });

  test('an email sent to them, and their asking for no more', () => {
    expect(
      describeEntry(aTimelineEntry({ kind: 'email_sent', actor: bisi, details: { message_id: 'M1' } })),
    ).toBe('Email sent by Bisi Ade.');
    // Sent by the app by itself (round C2; "We missed you", phase D).
    expect(describeEntry(aTimelineEntry({ kind: 'email_sent', actor: null, details: { message_id: 'M2', automatic: true } }))).toBe(
      'Email sent automatically.',
    );
    expect(describeEntry(aTimelineEntry({ kind: 'emails_stopped', actor: null, details: {} }))).toBe(
      'Asked for no more emails.',
    );
    expect(describeEntry(aTimelineEntry({ kind: 'emails_resumed', actor: bisi, details: {} }))).toBe(
      'Asked to get the church’s emails again.',
    );
  });
});

describe('describeEntry for people brought over from the old website (phase Q item 5)', () => {
  test('a first timer brought over, assigned or not, though the old site took them through its form', () => {
    const created = (assignedTo) =>
      aTimelineEntry({
        actor: null,
        details: { source: 'form', entered: 'old_site', assigned_to: assignedTo, consent_method: 'old_site' },
      });

    expect(describeEntry(created(bisi))).toBe('Brought over from the old website and assigned to Bisi Ade.');
    expect(describeEntry(created(null))).toBe('Brought over from the old website.');
  });

  test('a member brought over', () => {
    expect(
      describeEntry(
        aTimelineEntry({
          actor: null,
          details: { membership: 'member', source: null, entered: 'old_site', assigned_to: null, consent_method: 'old_site' },
        }),
      ),
    ).toBe('Brought over from the old website.');
  });

  test('a stop marked on the old website', () => {
    expect(
      describeEntry(
        aTimelineEntry({
          kind: 'stopped',
          actor: null,
          details: { status: 'currently_travelling', back_around_on: null, old_site: true },
        }),
      ),
    ).toBe('Marked “Currently travelling” on the old website.');
  });

  test('feedback from the old website, with or without an account here', () => {
    expect(describeEntry(aTimelineEntry({ kind: 'feedback', actor: null, details: { old_site: true } }))).toBe(
      'From the old website.',
    );
    expect(describeEntry(aTimelineEntry({ kind: 'feedback', actor: bisi, details: { old_site: true } }))).toBe(
      'Feedback from Bisi Ade, on the old website.',
    );
    expect(describeEntry(aTimelineEntry({ kind: 'feedback', actor: bisi, details: { old_site: false } }))).toBe(
      'Feedback from Bisi Ade.',
    );
  });

  test('details filled in from the old website for someone already here', () => {
    expect(
      describeEntry(
        aTimelineEntry({ kind: 'details_updated', actor: null, details: { fields: ['email', 'birthday'], old_site: true } }),
      ),
    ).toBe('Filled in from the old website: email and birthday.');
  });
});

describe('lookOf', () => {
  test('emails have a mail icon; asking for no more is a warning', () => {
    expect(lookOf('email_sent')).toEqual({ icon: Mail, tone: 'primary' });
    expect(lookOf('emails_stopped')).toEqual({ icon: MailX, tone: 'warning' });
    expect(lookOf('emails_resumed')).toEqual({ icon: MailCheck, tone: 'success' });
  });
});

describe('the welcome on the timeline (2E, ADR 0023)', () => {
  const wale = { id: 'U1', name: 'Wale Bello' };

  test.each([
    [{ kind: 'welcome_sent', actor: null, details: { channel: 'email' } }, 'Welcome email sent.'],
    [
      { kind: 'welcome_sent', actor: wale, details: { channel: 'email' } },
      'Welcome email sent by Wale Bello.',
    ],
    [
      { kind: 'welcome_sent', actor: wale, details: { channel: 'whatsapp' } },
      'Welcomed by WhatsApp by Wale Bello.',
    ],
    [{ kind: 'welcome_failed', actor: null, details: {} }, 'The welcome email couldn’t be sent.'],
  ])('%o reads “%s”', (entry, sentence) => {
    expect(describeEntry(entry)).toBe(sentence);
  });
});

test('a birthday message reads “Birthday message sent by …” with a cake (2F item 5; by hand, phase B)', () => {
  expect(describeEntry({ kind: 'birthday_greeting_sent', actor: tunde, details: { message_id: 'M1' } })).toBe(
    'Birthday message sent by Tunde Adebayo.',
  );
  expect(lookOf('birthday_greeting_sent')).toEqual({ icon: Cake, tone: 'success' });
});

describe('bookings (round 3A), in the church’s time zone', () => {
  const booking = { activity_id: 'B1', kind: 'call', due_at: '2026-12-10T10:30:00Z', users: [tunde, bisi] };

  test('booked, with who does it', () => {
    expect(
      describeEntry(aTimelineEntry({ kind: 'booked', actor: chidi, details: booking }), 'Africa/Lagos'),
    ).toBe('Chidi Eze booked a call for Thu 10 Dec, 11:30 am with Tunde Adebayo and Bisi Ade.');
  });

  test('booked by the one who does it', () => {
    expect(
      describeEntry(
        aTimelineEntry({
          kind: 'booked',
          actor: tunde,
          details: { ...booking, kind: 'visit', users: [tunde] },
        }),
        'Pacific/Auckland',
      ),
    ).toBe('Tunde Adebayo booked a visit for Thu 10 Dec, 11:30 pm.');
  });

  test('moved and cancelled', () => {
    expect(
      describeEntry(
        aTimelineEntry({ kind: 'booking_moved', actor: tunde, details: booking }),
        'Africa/Lagos',
      ),
    ).toBe('Tunde Adebayo moved the call to Thu 10 Dec, 11:30 am.');
    expect(
      describeEntry(
        aTimelineEntry({ kind: 'booking_cancelled', actor: tunde, details: booking }),
        'Africa/Lagos',
      ),
    ).toBe('Tunde Adebayo cancelled the call booked for Thu 10 Dec.');
  });

  test('each has its own look', () => {
    expect(
      new Set(['booked', 'booking_moved', 'booking_cancelled'].map((kind) => lookOf(kind).icon)).size,
    ).toBe(3);
    expect(lookOf('booked').icon).not.toBe(lookOf('unknown').icon);
  });
});

test('a message sent by hand reads as the API writes it, with its channel’s icon (round C2)', () => {
  expect(describeEntry({ kind: 'message_sent', actor: tunde, details: { message_id: 'M1', channel: 'whatsapp' } })).toBe(
    'WhatsApp message sent by Tunde Adebayo.',
  );
  expect(describeEntry({ kind: 'message_sent', actor: tunde, details: { message_id: 'M1', channel: 'whatsapp' } })).toBe(
    'WhatsApp message sent by Tunde Adebayo.',
  );
  expect(describeEntry({ kind: 'birthday_greeting_sent', actor: tunde, details: { message_id: 'M1', channel: 'whatsapp' } })).toBe(
    'Birthday message sent by WhatsApp by Tunde Adebayo.',
  );
  expect(describeEntry({ kind: 'birthday_greeting_sent', actor: tunde, details: { message_id: 'M1', channel: 'whatsapp' } })).toBe(
    'Birthday message sent by WhatsApp by Tunde Adebayo.',
  );
  expect(lookOf('message_sent')).toEqual({ icon: MessageCircle, tone: 'primary' });
});

test('the app’s own birthday email reads “Birthday email sent automatically.” (round C2)', () => {
  expect(describeEntry({ kind: 'birthday_greeting_sent', actor: null, details: { message_id: 'M1', channel: 'email', automatic: true } })).toBe(
    'Birthday email sent automatically.',
  );
});

test('stops, resumes and visits read in the church’s own words (phase M)', () => {
  const custom = aStopReason({ label: 'Serving elsewhere' });
  const words = statusWords(
    someFollowUpStatuses({ stages: { second_timer: { label: 'Returning guest' } }, reasons: [{ key: 'just_visiting', label: 'Passing through' }, custom] }),
  );
  const said = (entry) => describeEntry(aTimelineEntry(entry), 'Africa/Lagos', words);

  expect(said({ kind: 'stopped', actor: tunde, details: { status: custom.key, back_around_on: null } })).toBe(
    'Tunde Adebayo marked them “Serving elsewhere”.',
  );
  expect(said({ kind: 'resumed', actor: null, details: { status: 'just_visiting', consent_again: false, by_integration: true } })).toBe(
    'Their follow-up resumed when they became a member (they were Passing through).',
  );
  expect(
    said({ kind: 'visited', actor: null, details: { service: 'Sunday service', held_on: '2026-12-06', journey_status: 'second_timer', first: false } }),
  ).toBe('Came to Sunday service on 6 Dec 2026: now a Returning guest.');
});

describe('the photo on the timeline (phase R)', () => {
  const wale = { id: '01JACCOUNTWALE000000000000', name: 'Wale Bello' };

  // As the API's TimelineSentences says them, word for word.
  test.each([
    [{ kind: 'photo_added', actor: wale, details: {} }, 'Wale Bello added a photo. They agreed to it.'],
    [{ kind: 'photo_changed', actor: wale, details: {} }, 'Wale Bello changed the photo. They agreed to it.'],
    [{ kind: 'photo_removed', actor: wale, details: {} }, 'Wale Bello removed the photo.'],
  ])('%o reads “%s”', (entry, sentence) => {
    expect(describeEntry(entry)).toBe(sentence);
  });

  test('has its own looks', () => {
    expect(lookOf('photo_added')).not.toEqual(lookOf('something_new'));
    expect(lookOf('photo_removed')).not.toEqual(lookOf('something_new'));
  });
});
