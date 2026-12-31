import { AlignLeft, CircleCheck, Mail } from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router';
import { useSession } from '@/app/session';
import { Badge } from '@/components/ui/Badge/Badge';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { Pagination } from '@/components/ui/Pagination/Pagination';
import { Panel } from '@/components/ui/Panel/Panel';
import { RichTextEditor } from '@/components/ui/RichTextEditor/RichTextEditor';
import { Skeleton, TableSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { Table } from '@/components/ui/Table/Table';
import { TabLabel } from '@/components/ui/Tabs/TabLabel';
import { Tabs } from '@/components/ui/Tabs/Tabs';
import { personPath } from '@/features/people';
import { couldNotLoad } from '@/lib/api/queries';
import { formatDateTime } from '@/lib/format/format';
import { useMessage, useMessageRecipients } from '../api/useMessages';
import { CancelMessageDialog } from '../components/CancelMessageDialog';
import { ChecklistActions } from '../components/ChecklistActions';
import {
  DeliveryStrip,
  DeliveryStripSkeleton,
  MESSAGES_BACK,
  MessageBanner,
  MessageBannerSkeleton,
} from '../components/MessageBanner';
import { EMAIL_LIST } from '../hooks/useEmailList';
import { useSkipReasons } from '../hooks/useSkipReasons';
import { EMAIL_STATES, RECIPIENT_STATUS } from '../utils/labels';

const WENT_TO = 'Who it went to';
/** The page's column: the banner and each part under it, spaced as on a person's page (design A). */
const PAGE = 'flex flex-col gap-6';


/**
 * A row still to send by hand that the viewer may tick (round C2): the API
 * sends its words and number, or why it can't go any more, and it can always
 * be skipped.
 */
const tickable = (message, copy) => message.can.tick && copy.status === 'to_send';

/** A copy's state: what ZeptoMail said became of a sent email (phase Q), else how it went. */
function CopyState({ copy }) {
  const state = EMAIL_STATES[copy.email_state] ?? RECIPIENT_STATUS[copy.status];
  return <Badge tone={state?.tone}>{state?.label ?? copy.status}</Badge>;
}

/**
 * Each person's copy: who, how it went, and why not when it didn't; on a
 * checklist by hand the viewer may tick, what to do with a row still to send.
 * An address on a list that's nobody's in the app (ADR 0064) is shown to
 * admins, until the API forgets it.
 */
const copyColumns = (timeZone, reasons, message) => [
  {
    key: 'person',
    header: 'Person',
    primary: true,
    cell: (copy) =>
      copy.person ? (
        <Link to={personPath(copy.person)} className="font-semibold">
          {copy.person.name}
        </Link>
      ) : copy.email ? (
        <span className="font-medium wrap-anywhere">{copy.email}</span>
      ) : (
        <span className="font-normal text-ink-muted">{message?.audience?.kind === EMAIL_LIST ? 'An address on the list' : 'No longer in the list'}</span>
      ),
  },
  { key: 'status', header: 'Status', cell: (copy) => <CopyState copy={copy} /> },
  {
    key: 'note',
    header: 'Why',
    cell: (copy) =>
      reasons[copy.skip_reason ?? copy.cant_send] ??
      EMAIL_STATES[copy.email_state]?.why ??
      (copy.status === 'failed' ? (
        'The email couldn’t be delivered'
      ) : (
        <span className="text-ink-muted">–</span>
      )),
  },
  {
    key: 'sent',
    header: 'Sent',
    cell: (copy) =>
      copy.sent_at ? formatDateTime(copy.sent_at, timeZone) : <span className="text-ink-muted">–</span>,
  },
  ...(message?.can.tick
    ? [
        {
          key: 'tick',
          header: 'To do',
          cell: (copy) =>
            tickable(message, copy) ? (
              <ChecklistActions message={message} row={copy} />
            ) : (
              <span className="text-ink-muted">–</span>
            ),
        },
      ]
    : []),
];

const DID_NOT = 'no';
const WHO = [
  { id: 'all', label: 'Everyone in it' },
  { id: DID_NOT, label: 'Didn’t get it' },
];

/** An email to a group's people (phase Q), a page at a time, or only those who didn't get it. */
function GroupRecipients({ message, timeZone, reasons }) {
  const [who, setWho] = useState(WHO[0].id);
  const [page, setPage] = useState(1);
  const got = who === DID_NOT ? DID_NOT : undefined;
  const recipients = useMessageRecipients({
    id: message.id,
    got,
    page,
    sending: message.status === 'sending',
  });
  const columns = copyColumns(timeZone, reasons, message);

  const list = () => {
    if (recipients.isPending) return <TableSkeleton columns={columns} rows={5} caption={WENT_TO} />;
    if (couldNotLoad(recipients))
      return <ErrorState error={recipients.error} onRetry={() => recipients.refetch()} />;
    if (recipients.data.data.length === 0)
      return (
        <EmptyState
          icon={CircleCheck}
          title="Nobody missed it"
          description="Everyone it has gone to so far got it."
        />
      );
    return (
      <>
        <Table caption={WENT_TO} columns={columns} rows={recipients.data.data} rowKey={(copy) => copy.id} />
        <Pagination meta={recipients.data.meta} onPageChange={setPage} />
      </>
    );
  };

  return (
    <section aria-label={WENT_TO}>
      <Tabs
        label={WENT_TO}
        selectedKey={who}
        onSelectionChange={(key) => {
          setWho(key);
          setPage(1);
        }}
        items={WHO.map((item) => ({
          ...item,
          label:
            item.id === DID_NOT ? (
              <TabLabel
                label={item.label}
                count={message.counts.skipped + message.counts.failed + (message.tracking?.bounced ?? 0)}
                noun="people"
              />
            ) : (
              item.label
            ),
          content: list(),
        }))}
      />
    </section>
  );
}

/** What it said, as written (placeholders and all): a Panel by its round icon (design A). */
function MessageWords({ message }) {
  const byHand = message.channel === 'whatsapp';
  return (
    <Panel icon={AlignLeft} title="Message">
      {byHand ? (
        <p className="text-ui whitespace-pre-wrap text-ink wrap-break-word">{message.body_text}</p>
      ) : (
        <RichTextEditor label="As written" value={message.body_html} readOnly />
      )}
    </Panel>
  );
}

/** The page while the message loads, in its shape: the banner, the strip, the message and the copies table. */
function Loading({ timeZone }) {
  const reasons = useSkipReasons();
  return (
    <div className={PAGE}>
      <MessageBannerSkeleton />
      <DeliveryStripSkeleton />
      <div aria-hidden="true">
        <Panel icon={AlignLeft} title="Message">
          <div className="flex flex-col gap-3">
            <Skeleton className="h-4 w-full max-w-md" />
            <Skeleton className="h-4 w-full max-w-lg" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </Panel>
      </div>
      <TableSkeleton columns={copyColumns(timeZone, reasons)} rows={3} caption={WENT_TO} captionVisible />
    </div>
  );
}

/**
 * One message (2C item 1): what it said (as written, placeholders and all),
 * when it went or will go, and how each person's copy went, with why when
 * it wasn't sent. Its sender or a leader can cancel it while it's
 * scheduled. One by WhatsApp (round C2, spec 18.8) is a checklist:
 * its writer or an admin opens each row's WhatsApp, then marks it sent or skips it.
 * An email to a group (phase Q, ADR 0049) lists its people a page at a time,
 * and keeps itself up to date while it's still going.
 */
export function MessageDetailPage() {
  const { id } = useParams();
  const { me } = useSession();
  const timeZone = me.church.timezone;
  const message = useMessage(id);
  const reasons = useSkipReasons();
  const [cancelling, setCancelling] = useState(false);

  if (message.isPending) return <Loading timeZone={timeZone} />;
  if (couldNotLoad(message)) {
    return (
      <>
        <PageHeader title="Message" icon={Mail} back={MESSAGES_BACK} />
        <ErrorState error={message.error} onRetry={() => message.refetch()} />
      </>
    );
  }

  const data = message.data;
  const byHand = data.channel === 'whatsapp';

  return (
    <div className={PAGE}>
      <MessageBanner message={data} timeZone={timeZone} onCancel={() => setCancelling(true)} />
      <DeliveryStrip message={data} />
      <MessageWords message={data} />
      {data.audience ? (
        <GroupRecipients message={data} timeZone={timeZone} reasons={reasons} />
      ) : (
        <Table
          caption={byHand ? 'Who to send it to' : WENT_TO}
          captionVisible
          columns={copyColumns(timeZone, reasons, data)}
          rows={data.recipients ?? []}
          rowKey={(copy) => copy.id ?? copy.person?.id ?? `gone-${data.recipients.indexOf(copy)}`}
        />
      )}
      <CancelMessageDialog messageId={data.id} isOpen={cancelling} onOpenChange={setCancelling} />
    </div>
  );
}
