import { Mail, MessageCircle } from 'lucide-react';
import { formatCount, plural } from '@/lib/format/format';

/**
 * How a message goes (the API's channel): the app emails it, or a member
 * sends it by WhatsApp from their own phone (round C2, spec 18.8).
 * `message` names one, `phrase` mid-sentence.
 */
export const CHANNELS = Object.freeze({
  email: { label: 'Email', message: 'Email', phrase: 'email', icon: Mail },
  whatsapp: { label: 'WhatsApp', message: 'WhatsApp message', phrase: 'WhatsApp message', icon: MessageCircle },
});

/** A message's name in a list or a page's title: an email's subject, or "WhatsApp message". */
export const messageTitle = (message) => message.subject ?? CHANNELS[message.channel]?.message ?? 'Message';

/** Who sent a message: the app itself for an automatic one (round C2), else its sender. */
export const senderName = (message) => (message.automation ? 'Automatic' : message.sender?.name ?? null);

/** A message's status in words, with its badge tone. */
export const MESSAGE_STATUS = Object.freeze({
  scheduled: { label: 'Scheduled', tone: 'brand' },
  sending: { label: 'Sending', tone: 'warning' },
  to_send: { label: 'To send', tone: 'warning' },
  sent: { label: 'Sent', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
});

/** One person's copy, in words, with its badge tone. */
export const RECIPIENT_STATUS = Object.freeze({
  pending: { label: 'Waiting', tone: 'neutral' },
  to_send: { label: 'To send', tone: 'brand' },
  sent: { label: 'Sent', tone: 'success' },
  skipped: { label: 'Skipped', tone: 'warning' },
  failed: { label: 'Failed', tone: 'danger' },
});

/** Why someone's copy wasn't sent (the API's skip_reason), but for declining follow-up, which the church names: useSkipReasons has them all. */
export const SKIP_REASONS = Object.freeze({
  no_email: 'No email address',
  no_phone: 'No phone number',
  emails_stopped: 'Asked for no more emails',
  deleted: 'No longer in the church’s list',
  not_allowed: 'No longer allowed when it was due',
  already_welcomed: 'Already welcomed',
  address_welcomed: 'Someone with the same address was welcomed there',
  not_first_timer: 'Not a first timer',
  already_greeted: 'Already greeted that day',
  account_off: 'Account deactivated',
  bad_address: 'The address bounced before',
  left_newsletter: 'Left the newsletter',
  not_sent: 'Not sent',
});

/**
 * What ZeptoMail said became of a sent email (the API's email_state, phase
 * Q): shown in place of "Sent", with why for those that never reached them.
 */
export const EMAIL_STATES = Object.freeze({
  opened: { label: 'Opened', tone: 'success' },
  clicked: { label: 'Clicked a link', tone: 'success' },
  bounced: { label: 'Bounced', tone: 'danger', why: 'The address bounced for good' },
  spam: { label: 'Marked as spam', tone: 'danger', why: 'Their emails have stopped' },
});

/**
 * An email's opens, clicks, bounces and spam reports in words, leaving out
 * what nobody did; null when nothing is known (phase Q).
 * @param {{ opened: number, clicked: number, bounced: number, spam: number } | null | undefined} tracking
 */
export function trackingSummary(tracking) {
  if (!tracking) return null;
  const parts = [
    [tracking.opened, 'opened'],
    [tracking.clicked, 'clicked a link'],
    [tracking.bounced, 'bounced'],
    [tracking.spam, 'marked it as spam'],
  ]
    .filter(([count]) => count > 0)
    .map(([count, words]) => `${formatCount(count)} ${words}`);
  return parts.length === 0 ? null : parts.join(', ');
}

/** The groups an admin can email (the API's MessageAudience, phase Q), in the order they're offered; a unit goes by its own name. */
export const AUDIENCES = Object.freeze([
  { value: 'everyone', label: 'Everyone' },
  { value: 'members', label: 'All members' },
  { value: 'glory_team', label: 'The Glory Team' },
  { value: 'first_timers', label: 'All first timers' },
  { value: 'unit', label: 'One unit' },
]);

/** What a group is called; a list of emails (ADR 0064) isn't one, but reads as one. */
export const audienceLabel = (kind) => (kind === 'email_list' ? 'A list of emails' : (AUDIENCES.find((each) => each.value === kind)?.label ?? 'A group'));

/** A group's name: "Everyone", "Media", or "A unit" once the unit is gone. Null for people chosen one by one. */
const audienceName = ({ audience }) => {
  if (!audience) return null;
  return audience.kind === 'unit' ? (audience.unit?.name ?? 'A unit') : audienceLabel(audience.kind);
};

/** Who a message goes to: "3 people", or a group with how many are in it: "Everyone, 312 people". */
export const sentTo = (message) => [audienceName(message), plural(message.counts.total, 'person', 'people')].filter(Boolean).join(', ');

/**
 * How a message's copies went: "2 sent, 1 skipped". A scheduled or
 * cancelled message hasn't gone to anyone.
 * @param {{ status: string, counts: { pending: number, sent: number, skipped: number, failed: number } }} message
 */
export function deliverySummary({ status, counts }) {
  if (status === 'scheduled') return 'Not sent yet';
  if (status === 'cancelled') return 'Not sent';
  const parts = [
    [counts.sent, 'sent'],
    [counts.skipped, 'skipped'],
    [counts.failed, 'failed'],
    [counts.pending, 'waiting'],
    [counts.to_send ?? 0, 'to send'],
  ].filter(([count]) => count > 0);
  return parts.map(([count, word]) => `${count} ${word}`).join(', ') || 'Nobody';
}
