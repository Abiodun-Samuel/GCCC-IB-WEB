import {
  Ban,
  CalendarClock,
  CircleCheck,
  Clock3,
  Mail,
  Send,
  TriangleAlert,
  UserRound,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { PageBanner, PageBannerSkeleton } from '@/components/ui/PageBanner/PageBanner';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { StatusStrip } from '@/components/ui/StatusStrip/StatusStrip';
import { formatDateTime } from '@/lib/format/format';
import {
  CHANNELS,
  MESSAGE_STATUS,
  deliverySummary,
  messageTitle,
  senderName,
  sentTo,
  trackingSummary,
} from '../utils/labels';

export const MESSAGES_BACK = Object.freeze({ to: '/dashboard/messages', label: 'Messages' });
const SUBTITLE = 'Message';

/** The banner's four facts (design A); the second's term is Sends, Made or Sent once the message is known. */
const FACT_TERMS = Object.freeze([
  { key: 'how', icon: Mail, term: 'How' },
  { key: 'when', icon: Send, term: 'Sent' },
  { key: 'from', icon: UserRound, term: 'From' },
  { key: 'to', icon: Users, term: 'To' },
]);

const whenTerm = (status) => {
  if (status === 'scheduled') return 'Sends';
  return status === 'to_send' ? 'Made' : 'Sent';
};

function messageFacts(message, timeZone) {
  const channel = CHANNELS[message.channel] ?? CHANNELS.email;
  const scheduled = message.status === 'scheduled';
  const [how, when, from, to] = FACT_TERMS;
  return [
    {
      ...how,
      icon: channel.icon,
      value:
        message.channel === 'email' || !message.channel ? 'By email' : `By ${channel.label}, sent by hand`,
    },
    {
      ...when,
      icon: scheduled ? CalendarClock : Send,
      term: whenTerm(message.status),
      value: formatDateTime(scheduled ? message.send_at : (message.sent_at ?? message.created_at), timeZone),
    },
    { ...from, value: senderName(message) ?? 'Someone' },
    { ...to, value: sentTo(message) },
  ];
}

/**
 * The top of a message's page (design A): its title, its status, Cancel
 * message while it can be, and how, when, from whom and to whom it went.
 * @param {{ message: object, timeZone: string, onCancel: () => void }} props
 */
export function MessageBanner({ message, timeZone, onCancel }) {
  const status = MESSAGE_STATUS[message.status];
  return (
    <PageBanner
      title={messageTitle(message)}
      subtitle={SUBTITLE}
      icon={CHANNELS[message.channel]?.icon ?? Mail}
      labels={
        <Badge tone={status?.tone} size="md">
          {status?.label ?? message.status}
        </Badge>
      }
      actions={
        message.can.cancel && (
          <Button variant="feature-outline" onClick={onCancel}>
            Cancel message
          </Button>
        )
      }
      facts={messageFacts(message, timeZone)}
      back={MESSAGES_BACK}
    />
  );
}

/** The banner while the message loads: "Message" heads it, so the line under it is a bar until its kind is known. */
export function MessageBannerSkeleton() {
  return (
    <PageBannerSkeleton
      title={SUBTITLE}
      subtitle={<Skeleton as="span" className="inline-block h-3 w-20 bg-on-feature/10 align-middle" />}
      icon={Mail}
      labels={1}
      facts={FACT_TERMS}
      back={MESSAGES_BACK}
    />
  );
}

/** How delivery stands, in the strip's tone: amber when someone didn't get it, green when all went, grey when cancelled, else blue. */
function deliveryLook({ status, counts, tracking }) {
  if ((counts.failed ?? 0) + (counts.skipped ?? 0) + (tracking?.bounced ?? 0) > 0) {
    return { tone: 'warning', icon: TriangleAlert };
  }
  if (status === 'sent') return { tone: 'success', icon: CircleCheck };
  if (status === 'cancelled') return { tone: 'neutral', icon: Ban };
  return { tone: 'info', icon: Clock3 };
}

/**
 * Under the banner (design A): how the copies went ("3 sent, 1 failed", "Not
 * sent yet"), and what ZeptoMail said became of the emails once anything is
 * known (phase Q). A named part of the page, read when reached.
 * @param {{ message: object }} props
 */
export function DeliveryStrip({ message }) {
  const look = deliveryLook(message);
  return (
    <StatusStrip label="Delivery" tone={look.tone} icon={look.icon} title={deliverySummary(message)}>
      {trackingSummary(message.tracking)}
    </StatusStrip>
  );
}

/** The strip while the message loads: its icon and a bar for its line. */
export function DeliveryStripSkeleton() {
  return (
    <div data-skeleton-strip="" aria-hidden="true">
      <StatusStrip
        icon={Send}
        title={<Skeleton as="span" className="inline-block h-3.5 w-40 align-middle" />}
      />
    </div>
  );
}
