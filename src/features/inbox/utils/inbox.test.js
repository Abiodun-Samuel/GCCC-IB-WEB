import { describe, expect, it } from 'vitest';
import { dayHeading, groupByDay, hasUnread, listTime, peopleLine, previewOf, seenLine, timeOf } from './inbox';

const LAGOS = 'Africa/Lagos';
const NOW = new Date('2026-12-07T10:00:00Z');
const message = (overrides) => ({
  id: overrides.id ?? overrides.sent_at,
  body: 'Hello',
  author: { id: 'u-ada', name: 'Ada Obi', avatar_url: null },
  mine: false,
  sent_at: '2026-12-07T09:00:00Z',
  edited_at: null,
  deleted: false,
  can: { change: false },
  ...overrides,
});

describe('times and days', () => {
  it('reads a time in the church’s zone on the 12-hour clock', () => {
    expect(timeOf('2026-12-07T08:05:00Z', LAGOS)).toBe('9:05 am');
  });

  it('heads a day Today, Yesterday, else by its date, with the year only when it isn’t this one', () => {
    expect(dayHeading('2026-12-07', '2026-12-07')).toBe('Today');
    expect(dayHeading('2026-12-06', '2026-12-07')).toBe('Yesterday');
    expect(dayHeading('2026-11-30', '2026-12-07')).toBe('Mon 30 Nov');
    expect(dayHeading('2025-12-31', '2026-01-02')).toBe('Wed 31 Dec 2025');
  });

  it('dates an inbox row by its time today, Yesterday, then the day', () => {
    expect(listTime('2026-12-07T08:05:00Z', LAGOS, NOW)).toBe('9:05 am');
    expect(listTime('2026-12-06T08:05:00Z', LAGOS, NOW)).toBe('Yesterday');
    expect(listTime('2026-11-30T08:05:00Z', LAGOS, NOW)).toBe('Mon 30 Nov');
  });

  it('groups messages by the church’s day, keeping their order', () => {
    const late = message({ id: 'a', sent_at: '2026-12-06T23:30:00Z' });
    const early = message({ id: 'b', sent_at: '2026-12-06T22:30:00Z' });
    const next = message({ id: 'c', sent_at: '2026-12-07T09:00:00Z' });

    expect(groupByDay([early, late, next], LAGOS)).toEqual([
      { day: '2026-12-06', messages: [early] },
      { day: '2026-12-07', messages: [late, next] },
    ]);
  });
});

describe('previews', () => {
  it('says whose words they are: yours, a group member’s first name, or just the words', () => {
    const last = { preview: 'See you', author_name: 'Bola Ade', mine: false, deleted: false, sent_at: NOW.toISOString() };
    expect(previewOf(last, false)).toBe('See you');
    expect(previewOf(last, true)).toBe('Bola: See you');
    expect(previewOf({ ...last, mine: true }, true)).toBe('You: See you');
    expect(previewOf({ ...last, deleted: true, preview: null }, false)).toBe('Message deleted');
    expect(previewOf(null, false)).toBe('');
  });
});

describe('seen by', () => {
  const people = (reads) => [
    { id: 'me', name: 'Ada Obi', me: true, last_read_at: '2026-12-07T09:05:00Z' },
    ...reads.map(([name, at]) => ({ id: name, name, me: false, last_read_at: at })),
  ];
  const mine = [message({ mine: true, sent_at: '2026-12-07T09:05:00Z' })];

  it('says Seen in a conversation with one person once they’ve read your last message', () => {
    expect(seenLine(people([['Bola Ade', '2026-12-07T09:06:00Z']]), mine, false)).toBe('Seen');
    expect(seenLine(people([['Bola Ade', '2026-12-07T09:00:00Z']]), mine, false)).toBeNull();
  });

  it('names who has seen it in a group, or says everyone', () => {
    const reads = [
      ['Bola Ade', '2026-12-07T09:06:00Z'],
      ['Chidi Eze', '2026-12-07T09:00:00Z'],
      ['Dayo Ola', '2026-12-07T09:07:00Z'],
    ];
    expect(seenLine(people(reads), mine, true)).toBe('Seen by Bola Ade and Dayo Ola');
    expect(seenLine(people(reads.map(([name]) => [name, '2026-12-07T09:10:00Z'])), mine, true)).toBe('Seen by everyone');
  });

  it('says nothing when the last message isn’t yours, or nobody has read it', () => {
    expect(seenLine(people([['Bola Ade', '2026-12-07T09:06:00Z']]), [message({})], false)).toBeNull();
    expect(seenLine(people([['Bola Ade', null]]), mine, true)).toBeNull();
    expect(seenLine(people([]), [], false)).toBeNull();
  });
});

describe('something unread', () => {
  const thread = (lastRead, ...messages) => ({ conversation: { participants: [{ me: true, last_read_at: lastRead }] }, messages });

  it('is someone else’s message sent after you last read the conversation', () => {
    expect(hasUnread(thread('2026-12-07T08:00:00Z', message({})))).toBe(true);
    expect(hasUnread(thread('2026-12-07T09:00:00Z', message({})))).toBe(false);
    expect(hasUnread(thread(null, message({})))).toBe(true);
  });

  it('is never your own message, a deleted one or nothing at all', () => {
    expect(hasUnread(thread(null, message({ mine: true })))).toBe(false);
    expect(hasUnread(thread(null, message({ deleted: true, body: null })))).toBe(false);
    expect(hasUnread(thread(null))).toBe(false);
  });
});

describe('who is in a group', () => {
  const people = (...names) => [...names.map((name) => ({ name, me: false })), { name: 'Ada Obi', me: true }];

  it('puts you first, and counts the rest past three names', () => {
    expect(peopleLine(people('Bola Ade', 'Chidi Eze'))).toBe('You, Bola Ade and Chidi Eze');
    expect(peopleLine(people('Bola Ade', 'Chidi Eze', 'Dayo Ola'))).toBe('You, Bola Ade, Chidi Eze and Dayo Ola');
    expect(peopleLine(people('Bola Ade', 'Chidi Eze', 'Dayo Ola', 'Efe Uzo'))).toBe('You, Bola Ade, Chidi Eze and 2 others');
    expect(peopleLine(people())).toBe('You');
  });
});
