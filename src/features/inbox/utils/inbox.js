import { addDays, clockIn, dateAndTimeIn, formatChurchDate, formatChurchDay, todayIn } from '@/lib/format/format';

const AND = new Intl.ListFormat('en-GB', { type: 'conjunction' });

/**
 * A message's time in the church's zone, on the 12-hour clock: "9:05 am".
 * @param {string} iso
 * @param {string} timeZone
 */
export const timeOf = clockIn;

/**
 * A day's heading in a conversation: "Today", "Yesterday", "Mon 30 Nov", or
 * with its year when it isn't this one.
 * @param {string} day 'YYYY-MM-DD'
 * @param {string} today 'YYYY-MM-DD', the church's
 */
export function dayHeading(day, today) {
  if (day === today) return 'Today';
  if (day === addDays(today, -1)) return 'Yesterday';
  return day.slice(0, 4) === today.slice(0, 4) ? formatChurchDay(day) : formatChurchDate(day);
}

/**
 * When an inbox row's last message came: its time today, "Yesterday", then the day.
 * @param {string} iso
 * @param {string} timeZone
 * @param {Date} [now]
 */
export function listTime(iso, timeZone, now = new Date()) {
  const today = todayIn(timeZone, now);
  const { date } = dateAndTimeIn(iso, timeZone);
  return date === today ? clockIn(iso, timeZone) : dayHeading(date, today);
}

/**
 * Messages under the church's days they were sent on, in their order.
 * @template {{ sent_at: string }} M
 * @param {M[]} messages oldest first
 * @param {string} timeZone
 * @returns {{ day: string, messages: M[] }[]}
 */
export function groupByDay(messages, timeZone) {
  const days = [];
  for (const message of messages) {
    const day = dateAndTimeIn(message.sent_at, timeZone).date;
    if (days.at(-1)?.day !== day) days.push({ day, messages: [] });
    days.at(-1).messages.push(message);
  }
  return days;
}

/**
 * An inbox row's last message in short: "You: …" for yours, "Bola: …" in a
 * group, the words alone from the one other person; never a deleted one's.
 * @param {{ preview: string | null, author_name: string | null, mine: boolean, deleted: boolean } | null} last
 * @param {boolean} isGroup
 */
export function previewOf(last, isGroup) {
  if (!last) return '';
  if (last.deleted) return 'Message deleted';
  if (last.mine) return `You: ${last.preview}`;
  if (!isGroup) return last.preview;
  return `${(last.author_name ?? 'Someone').split(' ')[0]}: ${last.preview}`;
}

/**
 * Who has read your last message, when the conversation's last message is
 * yours: "Seen" with one other person; in a group, "Seen by Bola Ade and
 * Dayo Ola", or "Seen by everyone". Null when there's nothing to say.
 * @param {{ me: boolean, name: string, last_read_at: string | null }[]} participants everyone still in it
 * @param {{ mine: boolean, deleted: boolean, sent_at: string }[]} messages oldest first
 * @param {boolean} isGroup
 * @returns {string | null}
 */
export function seenLine(participants, messages, isGroup) {
  const last = messages.at(-1);
  if (!last?.mine || last.deleted) return null;

  const others = participants.filter((person) => !person.me);
  const sent = Date.parse(last.sent_at);
  const seen = others.filter((person) => person.last_read_at && Date.parse(person.last_read_at) >= sent);
  if (seen.length === 0) return null;
  if (!isGroup) return 'Seen';
  return seen.length === others.length ? 'Seen by everyone' : `Seen by ${AND.format(seen.map((person) => person.name))}`;
}

/** How many names a group's header shows before "and 3 others". */
const NAMED = 3;

/**
 * Who is in a group, the viewer first: "You, Bola Ade and Chidi Eze", or
 * "You, Bola Ade, Chidi Eze and 17 others".
 * @param {{ me: boolean, name: string }[]} participants by name
 */
export function peopleLine(participants) {
  const names = ['You', ...participants.filter((person) => !person.me).map((person) => person.name)];
  // One more than the limit is named rather than "and 1 other".
  if (names.length <= NAMED + 1) return AND.format(names);
  return AND.format([...names.slice(0, NAMED), `${names.length - NAMED} others`]);
}

/**
 * Whether the conversation holds something the viewer hasn't read: the
 * API's own rule, a message from someone else sent after they last read it.
 * @param {{ conversation: { participants: object[] }, messages: object[] }} thread
 */
export function hasUnread({ conversation, messages }) {
  const last = messages.findLast((message) => !message.mine && !message.deleted);
  if (!last) return false;
  const read = conversation.participants.find((person) => person.me)?.last_read_at;
  return !read || Date.parse(last.sent_at) > Date.parse(read);
}
