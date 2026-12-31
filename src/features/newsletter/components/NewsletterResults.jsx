import { AlignLeft, CalendarClock, CircleCheck, CircleSlash, Send } from 'lucide-react';
import { useSession } from '@/app/session';
import { Alert } from '@/components/ui/Alert/Alert';
import { Card } from '@/components/ui/Card/Card';
import { CompactStats, CompactStatsSkeleton } from '@/components/ui/CompactStats/CompactStats';
import { Panel } from '@/components/ui/Panel/Panel';
import { RichTextEditor } from '@/components/ui/RichTextEditor/RichTextEditor';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { StatusStrip } from '@/components/ui/StatusStrip/StatusStrip';
import { formatCount, formatDateTime } from '@/lib/format/format';
import { useNewsletterOverview } from '../api/useNewsletters';
import { goesTo, peopleCount, returnedWords } from '../utils/labels';
import { MailboxStrip } from './MailboxStrip';

const PAGE = 'flex flex-col gap-6';
const COUNTS_GRID = 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6';

/** Each state's strip: its tone and icon, and what it says. */
const STRIPS = {
  scheduled: {
    tone: 'info',
    icon: CalendarClock,
    say: ({ send_at: at, audience }, timeZone) => `Goes on ${formatDateTime(at, timeZone)}, to whoever is in ${goesTo(audience)} then.`,
  },
  sending: {
    tone: 'info',
    icon: Send,
    say: ({ counts }, _timeZone, mailbox) =>
      `${formatCount(counts.sent)} of ${formatCount(counts.total)} have gone. ${
        mailbox?.left_today === 0
          ? `Today’s limit of ${formatCount(mailbox.daily_limit)} is used up, so the rest go as soon as there’s room again.`
          : 'A few go each minute.'
      }`,
  },
  sent: {
    tone: 'success',
    icon: CircleCheck,
    say: ({ counts, sent_at: at }, timeZone) => `Sent to ${peopleCount(counts.sent)}. It finished on ${formatDateTime(at, timeZone)}.`,
  },
  cancelled: {
    tone: 'neutral',
    icon: CircleSlash,
    say: ({ counts }) => `Stopped. ${peopleCount(counts.sent)} got it; ${formatCount(counts.skipped)} didn’t.`,
  },
};

/**
 * How a newsletter is going, or went (ADR 0067), and what it said. The
 * numbers follow it while it's still going out. Opens and clicks aren't
 * counted: a newsletter carries nothing that watches its reader.
 * @param {{ newsletter: object }} props any but a draft
 */
export function NewsletterResults({ newsletter }) {
  const { me } = useSession();
  const overview = useNewsletterOverview();
  const mailbox = overview.data?.mailbox;
  const { status, counts, problem, body_html: bodyHtml, started_at: startedAt } = newsletter;
  const { tone, icon, say } = STRIPS[status];
  // Until its mailbox is read for them (ADR 0069), nobody knows, which isn't none.
  const knowsReturns = Boolean(mailbox?.reports.set_up) || counts.returned > 0;

  return (
    <div className={PAGE}>
      {/* Only one that still has some to send is held up by its mailbox. */}
      {(status === 'scheduled' || status === 'sending') && <MailboxStrip mailbox={mailbox} />}
      <StatusStrip tone={tone} icon={icon} label="How it’s going">
        {say(newsletter, me.church.timezone, mailbox)}
      </StatusStrip>
      {startedAt && (
        <Card>
          <CompactStats
            label="How it went"
            className={COUNTS_GRID}
            stats={[
              { label: 'Sent', value: formatCount(counts.sent) },
              { label: 'Waiting', value: formatCount(counts.waiting) },
              { label: 'Failed', value: formatCount(counts.failed), warn: counts.failed > 0 },
              { label: 'Not sent', value: formatCount(counts.skipped) },
              { label: 'Unsubscribed', value: formatCount(counts.unsubscribed) },
              { label: 'Came back', value: knowsReturns ? formatCount(counts.returned) : '–', warn: counts.returned > 0 },
            ]}
          />
        </Card>
      )}
      {counts.failed > 0 && problem && (
        <Alert variant="warning" title="Some couldn’t be delivered">
          <span className="wrap-anywhere">The mail server’s last reason: {problem}</span>
        </Alert>
      )}
      {counts.returned > 0 && (
        <Alert variant="warning" title="Some came back">
          {returnedWords(counts)}
        </Alert>
      )}
      <Panel icon={AlignLeft} title="Newsletter">
        <RichTextEditor label="As written" value={bodyHtml} readOnly />
      </Panel>
    </div>
  );
}

/** The results while they load: the strip, the numbers (one that's scheduled has none yet) and the words. */
export function NewsletterResultsSkeleton({ counts = true }) {
  return (
    <div aria-hidden="true" data-newsletter-results-skeleton="" className={PAGE}>
      <Skeleton className="h-18 w-full rounded-control" />
      {counts && (
        <Card>
          <CompactStatsSkeleton count={6} className={COUNTS_GRID} />
        </Card>
      )}
      <Panel icon={AlignLeft} title="Newsletter">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-4 w-full max-w-md" />
          <Skeleton className="h-4 w-full max-w-lg" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </Panel>
    </div>
  );
}
