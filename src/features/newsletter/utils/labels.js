import { formatCount, formatMonth, plural } from '@/lib/format/format';

/** Where a newsletter is, in words, with its badge tone. */
export const NEWSLETTER_STATUS = Object.freeze({
  draft: { label: 'Draft', tone: 'neutral' },
  scheduled: { label: 'Scheduled', tone: 'brand' },
  sending: { label: 'Sending', tone: 'warning' },
  sent: { label: 'Sent', tone: 'success' },
  cancelled: { label: 'Stopped', tone: 'neutral' },
});

/** The list's filter: the API's `sent` is also those going out and those stopped. */
export const NEWSLETTER_FILTER = Object.freeze([
  { value: 'all', label: 'All newsletters' },
  { value: 'draft', label: 'Drafts' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'sent', label: 'Sent' },
]);

/**
 * The groups a newsletter can go to (the API's NewsletterGroup, ADR 0069), in
 * the order they're shown. `choice` is what its box says when that's longer.
 */
export const NEWSLETTER_GROUPS = Object.freeze([
  { value: 'subscribers', label: 'Subscribers', description: 'Whoever signed up, or agreed to get it' },
  { value: 'members', label: 'Members', description: 'Everyone recorded as a member' },
  { value: 'glory_team', label: 'Glory Team', choice: 'Glory Team (workers)', description: 'Whoever is in a unit or runs the church' },
  { value: 'leaders', label: 'Leaders', description: 'Leaders and assistant leaders of any unit' },
  { value: 'first_timers', label: 'First timers', description: 'Visitors who aren’t members yet' },
]);

const NAMES = new Intl.ListFormat('en-GB', { type: 'conjunction' });

/**
 * Who a newsletter goes to: "Subscribers, Leaders and Choir". Null when
 * nobody is chosen yet.
 * @param {{ groups: string[], units: { name: string | null }[] }} audience a unit deleted since has no name
 */
export function goesTo({ groups, units }) {
  const names = [
    ...NEWSLETTER_GROUPS.filter(({ value }) => groups.includes(value)).map(({ label }) => label),
    ...units.map(({ name }) => name ?? 'a deleted unit'),
  ];
  return names.length === 0 ? null : NAMES.format(names);
}

/**
 * What came back, in sentences (ADR 0069): to addresses that don't work, taken
 * for spam, or not delivered this time.
 * @param {{ returned: number, returned_dead: number, returned_spam: number }} counts
 */
export function returnedWords({ returned, returned_dead: dead, returned_spam: spam }) {
  const others = returned - dead - spam;
  return [
    dead > 0 && `${formatCount(dead)} went to ${dead === 1 ? 'an address that doesn’t' : 'addresses that don’t'} work, so newsletters and messages stopped going there.`,
    spam > 0 && `${formatCount(spam)} ${spam === 1 ? 'was' : 'were'} refused as spam.`,
    others > 0 && `${formatCount(others)} couldn’t be delivered this time, such as to a full mailbox, and will be tried with the next newsletter.`,
  ]
    .filter(Boolean)
    .join(' ');
}

/** Where someone on the list is, with its badge tone. */
export const SUBSCRIBER_STATUS = Object.freeze({
  subscribed: { label: 'Subscribed', tone: 'success' },
  pending: { label: 'Not confirmed', tone: 'warning' },
  unsubscribed: { label: 'Unsubscribed', tone: 'neutral' },
});

/** Someone whose address emails came back from for good (ADR 0069), wherever they are on the list. */
export const BOUNCED = 'bounced';
export const DEAD_ADDRESS = 'Address doesn’t work';

export const SUBSCRIBER_FILTER = Object.freeze([
  { value: 'all', label: 'Everyone' },
  ...Object.entries(SUBSCRIBER_STATUS).map(([value, { label }]) => ({ value, label })),
  { value: BOUNCED, label: DEAD_ADDRESS },
]);

/** How someone came to be on the list. */
export const SUBSCRIBER_SOURCE = Object.freeze({ website: 'The website', added: 'Added by an admin', church: 'A newsletter to a group' });

export const peopleCount = (count) => plural(count, 'person', 'people');

/**
 * What came of adding people, in sentences: "3 people added. 1 was
 * subscribed already."
 * @param {{ added: number, already: number, unsubscribed: number, left_out: number }} result
 */
export function addedWords({ added, already, unsubscribed, left_out: leftOut }) {
  return [
    `${added === 0 ? 'Nobody new' : peopleCount(added)} added.`,
    already > 0 && `${formatCount(already)} ${already === 1 ? 'was' : 'were'} subscribed already.`,
    unsubscribed > 0 && `${formatCount(unsubscribed)} unsubscribed before, so only they can join again.`,
    leftOut > 0 && `${formatCount(leftOut)} can’t be emailed.`,
  ]
    .filter(Boolean)
    .join(' ');
}

/** The growth chart's caption and kind, shared with its placeholder. */
export const GROWTH_FIGURE = Object.freeze({ title: 'Joined and left each month', kind: 'bar', labelHeading: 'Month' });

/**
 * The growth chart: how many joined and left in each of the last 12 months.
 * Nothing to draw until someone has.
 * @param {{ month: string, joined: number, left: number }[]} growth oldest first
 */
export function growthChart(growth) {
  const joined = growth.reduce((sum, row) => sum + row.joined, 0);
  const left = growth.reduce((sum, row) => sum + row.left, 0);
  if (joined + left === 0) return { labels: [], series: [], summary: '' };
  return {
    labels: growth.map(({ month }) => formatMonth(month)),
    series: [
      { label: 'Joined', values: growth.map((row) => row.joined) },
      { label: 'Left', values: growth.map((row) => row.left) },
    ],
    summary: `${peopleCount(joined)} joined and ${formatCount(left)} left in the last 12 months.`,
  };
}
