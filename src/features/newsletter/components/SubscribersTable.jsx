import { MailWarning, Pencil, RotateCcw, Trash2, UserMinus } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { RowActions } from '@/components/ui/RowActions/RowActions';
import { SelectionBar, tickedOnPage } from '@/components/ui/SelectionBar/SelectionBar';
import { Table } from '@/components/ui/Table/Table';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { formatDateTime } from '@/lib/format/format';
import { useRetrySubscriberAddress } from '../api/useSubscribers';
import { DEAD_ADDRESS, SUBSCRIBER_SOURCE, SUBSCRIBER_STATUS, peopleCount } from '../utils/labels';
import { EditSubscriberDialog } from './EditSubscriberDialog';
import { SubscriberDialogs } from './SubscriberDialogs';

const NONE = <span className="text-ink-muted">–</span>;

/** Where they are on the list, and whether emails to them come back (ADR 0069). */
const Status = ({ subscriber: { status, bounced_at: bouncedAt } }) => (
  <span className="flex flex-wrap gap-1.5">
    <Badge tone={SUBSCRIBER_STATUS[status]?.tone}>{SUBSCRIBER_STATUS[status]?.label ?? status}</Badge>
    {bouncedAt && (
      <Badge tone="danger" icon={MailWarning}>
        {DEAD_ADDRESS}
      </Badge>
    )}
  </span>
);

/** A cell's main words with a quieter line under them, so every column, and the row's menu, fits a laptop's screen. */
const TwoLines = ({ first, second }) => (
  <span className="flex flex-col gap-0.5">
    <span>{first}</span>
    {second && <span className="text-caption font-normal text-ink-muted">{second}</span>}
  </span>
);

/** The list's columns: who, where they are, when they joined and how, when they left. `actions` builds each row's menu. */
export const subscriberColumns = (timeZone, actions = () => []) => [
  { key: 'email', header: 'Subscriber', primary: true, wrap: true, cell: (row) => <TwoLines first={row.email} second={row.first_name} /> },
  { key: 'status', header: 'Status', cell: (row) => <Status subscriber={row} /> },
  {
    key: 'joined',
    header: 'Joined',
    cell: (row) => <TwoLines first={row.confirmed_at ? formatDateTime(row.confirmed_at, timeZone) : NONE} second={SUBSCRIBER_SOURCE[row.source] ?? row.source} />,
  },
  { key: 'left', header: 'Left', cell: (row) => (row.unsubscribed_at ? formatDateTime(row.unsubscribed_at, timeZone) : NONE) },
  { key: 'actions', header: 'Actions', cell: (row) => <RowActions label={`Actions for ${row.email}`} items={actions(row)} /> },
];

/**
 * The newsletter's subscribers as a table (ADR 0067): tick boxes for acting
 * on many, and each row's menu. Ticks clear whenever the list changes (`key`
 * from the page), so nothing hidden is ever acted on.
 * @param {{ rows: object[], timeZone: string }} props
 */
export function SubscribersTable({ rows, timeZone }) {
  const [selected, setSelected] = useState(() => new Set());
  const [editing, setEditing] = useState(null);
  const toast = useToast();
  const retry = useRetrySubscriberAddress();
  const [asking, setAsking] = useState({ act: null, ids: [] });
  const ask = (act, ids) => setAsking({ act, ids });
  // The ids stay while it closes, so its words don't change on the way out.
  const close = () => setAsking((current) => ({ ...current, act: null }));

  const tryAgain = ({ id, email }) =>
    retry.mutate(id, {
      onSuccess: () => toast.success(`Emails will go to ${email} again.`),
      onError: (error) => toast.error(`Couldn’t try this address again. ${errorMessage(error)}`),
    });

  const actions = (row) =>
    [
      { id: 'edit', label: 'Edit', icon: Pencil, onAction: () => setEditing(row) },
      row.bounced_at && { id: 'retry', label: 'Try this address again', icon: RotateCcw, onAction: () => tryAgain(row) },
      row.status !== 'unsubscribed' && { id: 'unsubscribe', label: 'Unsubscribe', icon: UserMinus, onAction: () => ask('unsubscribe', [row.id]) },
      { id: 'delete', label: 'Delete', icon: Trash2, tone: 'danger', onAction: () => ask('delete', [row.id]) },
    ].filter(Boolean);

  return (
    <>
      <Table
        toolbar={
          <SelectionBar
            label="Selected subscribers"
            onPage={tickedOnPage(rows, (row) => selected.has(row.id))}
            onSelectPage={(on) => setSelected(on ? new Set(rows.map((row) => row.id)) : new Set())}
            selected={selected.size > 0 ? peopleCount(selected.size) : null}
            onClear={() => setSelected(new Set())}
          >
            <Button size="sm" variant="secondary" onClick={() => ask('unsubscribe', [...selected])}>
              <UserMinus className="size-4" aria-hidden="true" />
              Unsubscribe
            </Button>
            <Button size="sm" variant="secondary" onClick={() => ask('delete', [...selected])}>
              <Trash2 className="size-4" aria-hidden="true" />
              Delete
            </Button>
          </SelectionBar>
        }
        caption="Subscribers"
        columns={subscriberColumns(timeZone, actions)}
        rows={rows}
        rowKey={(row) => row.id}
        selection={{ selectedKeys: selected, onChange: setSelected, rowLabel: (row) => `Select ${row.email}` }}
      />
      {editing && <EditSubscriberDialog subscriber={editing} onClose={() => setEditing(null)} />}
      <SubscriberDialogs {...asking} onClose={close} onDone={() => (close(), setSelected(new Set()))} />
    </>
  );
}
