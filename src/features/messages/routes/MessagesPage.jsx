import { CalendarClock, FileText, Image, Mail } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { runsChurch, seesAllPeople, useSession } from '@/app/session';
import { Badge } from '@/components/ui/Badge/Badge';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { Pagination } from '@/components/ui/Pagination/Pagination';
import { RelativeTime } from '@/components/ui/RelativeTime/RelativeTime';
import { TableSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { Table } from '@/components/ui/Table/Table';
import { Tabs } from '@/components/ui/Tabs/Tabs';
import { FIRST_TIMERS_PATH, MEMBERS_PATH } from '@/features/people';
import { couldNotLoad } from '@/lib/api/queries';
import { formatDateTime } from '@/lib/format/format';
import { useMessages, useMessageTemplates } from '../api/useMessages';
import { MessageRowActions } from '../components/MessageRowActions';
import { TemplateRowActions } from '../components/TemplateRowActions';
import { MESSAGE_STATUS, deliverySummary, messageTitle, sentTo, senderName } from '../utils/labels';
import { templateUse } from '../utils/placeholders';

const TABS = [
  { id: 'sent', label: 'Sent' },
  { id: 'scheduled', label: 'Scheduled' },
  { id: 'templates', label: 'Templates' },
];

/** The message tables' columns; "Sent by" only for leaders, who see everyone's. */
const messageColumns = ({ scheduled, timeZone, isLeader }) =>
  [
    {
      key: 'message',
      header: 'Message',
      primary: true,
      cell: (message) => (
        <Link to={`/dashboard/messages/${message.id}`} className="font-semibold wrap-break-word">
          {messageTitle(message)}
        </Link>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (message) => <Badge tone={MESSAGE_STATUS[message.status]?.tone}>{MESSAGE_STATUS[message.status]?.label ?? message.status}</Badge>,
    },
    { key: 'people', header: 'To', cell: sentTo },
    { key: 'delivery', header: 'Delivery', cell: deliverySummary },
    scheduled
      ? { key: 'when', header: 'Sends', cell: (message) => formatDateTime(message.send_at, timeZone) }
      : { key: 'when', header: 'When', cell: (message) => <RelativeTime iso={message.sent_at ?? message.created_at} timeZone={timeZone} /> },
    isLeader && { key: 'sender', header: 'Sent by', cell: (message) => senderName(message) ?? <span className="text-ink-muted">Someone</span> },
    { key: 'actions', header: 'Actions', cell: (message) => <MessageRowActions message={message} /> },
  ].filter(Boolean);

const EMPTY = {
  sent: { icon: Mail, title: 'No messages sent yet', description: 'Choose people on First timers or Members, then pick Send email. You can send it by WhatsApp from there too.' },
  scheduled: { icon: CalendarClock, title: 'Nothing scheduled', description: 'Messages you schedule for later wait here until they go.' },
};
const ADMIN_EMPTY = 'Pick New message to email everyone, a group or people you choose.';

function MessageList({ status, timeZone, isLeader, canEmailGroups }) {
  const [page, setPage] = useState(1);
  const messages = useMessages({ status, page });
  const columns = messageColumns({ scheduled: status === 'scheduled', timeZone, isLeader });
  const caption = status === 'scheduled' ? 'Scheduled messages' : 'Sent messages';

  if (messages.isPending) return <TableSkeleton columns={columns} rows={5} caption={caption} />;
  if (couldNotLoad(messages)) return <ErrorState error={messages.error} onRetry={() => messages.refetch()} />;
  if (messages.data.data.length === 0) {
    const empty = { ...EMPTY[status], ...(status === 'sent' && canEmailGroups ? { description: ADMIN_EMPTY } : {}) };
    // The header's links go to First timers and Members; the empty tab doesn't repeat them.
    return <EmptyState icon={empty.icon} title={empty.title} description={empty.description} />;
  }

  return (
    <>
      <Table caption={caption} columns={columns} rows={messages.data.data} rowKey={(message) => message.id} />
      <Pagination meta={messages.data.meta} onPageChange={setPage} />
    </>
  );
}

const templateColumns = ({ timeZone, canManage }) =>
  [
  {
    key: 'name',
    header: 'Name',
    primary: true,
    cell: (template) => (
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {canManage ? (
          <Link to={`/dashboard/messages/templates/${template.id}`} className="font-semibold wrap-break-word">
            {template.name}
          </Link>
        ) : (
          template.name
        )}
        {templateUse(template) && (
          <Badge tone="brand" size="xs">
            {templateUse(template)}
          </Badge>
        )}
      </span>
    ),
  },
  { key: 'subject', header: 'Subject', cell: (template) => template.subject },
  { key: 'updated', header: 'Changed', cell: (template) => <RelativeTime iso={template.updated_at} timeZone={timeZone} /> },
  canManage && { key: 'actions', header: 'Actions', cell: (template) => <TemplateRowActions template={template} /> },
  ].filter(Boolean);

function TemplateList({ timeZone, canManage }) {
  const templates = useMessageTemplates();
  const columns = templateColumns({ timeZone, canManage });

  if (templates.isPending) return <TableSkeleton columns={columns} rows={4} caption="Templates" />;
  if (couldNotLoad(templates)) return <ErrorState error={templates.error} onRetry={() => templates.refetch()} />;
  if (templates.data.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="No templates yet"
        description={
          canManage
            ? 'Save a message you send often, such as a welcome, and start from it next time.'
            : 'Your church’s leaders can save messages here for everyone to start from.'
        }
        action={
          canManage && (
            <Link to="/dashboard/messages/templates/new" variant="button">
              New template
            </Link>
          )
        }
      />
    );
  }

  return <Table caption="Templates" columns={columns} rows={templates.data} rowKey={(template) => template.id} />;
}

/**
 * Messages (2C item 1): the emails sent to the people the church follows up,
 * the ones waiting to go, and the templates to start from. Leaders see the
 * church's messages and manage templates; workers see their own messages.
 * A message starts from the people chosen on First timers or Members
 * (spec 8, phase O); an admin's starts here, for a group or for people they
 * choose (phase Q). Images opens the pictures for emails (phase B).
 */
export function MessagesPage() {
  const { me } = useSession();
  const isLeader = seesAllPeople(me);
  const timeZone = me.church.timezone;
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((item) => item.id === params.get('tab')) ? params.get('tab') : 'sent';

  const content = {
    sent: <MessageList status="sent" timeZone={timeZone} isLeader={isLeader} canEmailGroups={runsChurch(me)} />,
    scheduled: <MessageList status="scheduled" timeZone={timeZone} isLeader={isLeader} />,
    templates: <TemplateList timeZone={timeZone} canManage={isLeader} />,
  };

  return (
    <>
      <PageHeader
        title="Messages"
        icon={Mail}
        description={isLeader ? 'Emails to the people your church follows up.' : 'Emails you’ve sent to the people you follow up.'}
        actions={
          <div className="flex flex-wrap gap-3">
            <Link to="/dashboard/messages/images" variant="button" buttonVariant="secondary">
              <Image className="size-4" aria-hidden="true" />
              Images
            </Link>
            {isLeader && (
              <Link to="/dashboard/messages/templates/new" variant="button" buttonVariant="secondary">
                New template
              </Link>
            )}
            {runsChurch(me) ? (
              <Link to="/dashboard/messages/new" variant="button">
                New message
              </Link>
            ) : (
              <>
                <Link to={MEMBERS_PATH} variant="button" buttonVariant="secondary">
                  Email members
                </Link>
                <Link to={FIRST_TIMERS_PATH} variant="button">
                  Email first timers
                </Link>
              </>
            )}
          </div>
        }
      />
      <Tabs
        label="Which messages"
        selectedKey={tab}
        onSelectionChange={(key) => setParams(key === 'sent' ? {} : { tab: key }, { replace: true })}
        items={TABS.map((item) => ({ ...item, content: content[item.id] }))}
      />
    </>
  );
}
