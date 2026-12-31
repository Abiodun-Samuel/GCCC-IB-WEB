import { Mail, MailOpen, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { Checkbox } from '@/components/ui/Checkbox/Checkbox';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { IconBadge } from '@/components/ui/IconBadge/IconBadge';
import { Link } from '@/components/ui/Link/Link';
import { RelativeTime } from '@/components/ui/RelativeTime/RelativeTime';
import { RowActions } from '@/components/ui/RowActions/RowActions';
import { SelectionBar, SelectionBarSkeleton, tickedOnPage } from '@/components/ui/SelectionBar/SelectionBar';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { cn } from '@/lib/cn';
import { useDeleteNotifications, useMarkRead, useMarkUnread } from '../api/useNotifications';
import { byDay } from '../utils/days';
import { groupIcon } from '../utils/groups';

const LIST = 'divide-y divide-line rounded-control border border-line bg-surface';
/** A row: its tick box, its kind's icon, the words over when it came, then its menu. */
const ROW = 'flex items-center gap-3 px-4 py-2';
const DAY = 'mb-2 text-ui font-semibold text-ink-muted';
const SKELETON_ROWS = 6;

const inWords = (count) => (count === 1 ? '1 notification' : `${count} notifications`);

function NotificationRow({ notification, timeZone, isSelected, onSelect, onOpen, actions }) {
  const unread = notification.read_at === null;

  return (
    <li className={cn(ROW, 'transition-colors hover:bg-surface-muted')}>
      <Checkbox isSelected={isSelected} onChange={onSelect}>
        <span className="sr-only">{`Select “${notification.text}”`}</span>
      </Checkbox>
      <IconBadge icon={groupIcon(notification.group)} tone={unread ? 'primary' : 'neutral'} className="hidden sm:inline-flex" />
      <Link
        to={notification.to}
        onClick={() => onOpen(notification)}
        className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-inner py-1 text-ink no-underline hover:text-ink"
      >
        <span className={cn('text-ui wrap-break-word', unread ? 'font-semibold' : 'font-normal')}>{notification.text}</span>
        <span className="flex items-center gap-1.5 text-caption font-normal text-ink-muted">
          {unread && <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-action" />}
          <RelativeTime iso={notification.created_at} timeZone={timeZone} />
          {unread && <span className="sr-only">, Unread</span>}
        </span>
      </Link>
      <RowActions label={`Actions for “${notification.text}”`} items={actions} />
    </li>
  );
}

/** While the list loads: the bar, a day and rows of the same shape. */
export function NotificationListSkeleton() {
  return (
    <div aria-hidden="true">
      <SelectionBarSkeleton standalone />
      <Skeleton className="mt-5 mb-2 h-5 w-16" />
      <div className={LIST}>
        {Array.from({ length: SKELETON_ROWS }, (_, index) => (
          <div key={index} data-skeleton-row="" className={ROW}>
            <Skeleton className="size-5" />
            <div className="hidden sm:block">
              <Skeleton className="size-9 shrink-0" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-1.5">
              <Skeleton className="h-4 w-3/4 max-w-md" />
              <Skeleton className="h-3.5 w-24" />
            </div>
            <Skeleton control="sm" className="w-10" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Asks before deleting some for good; `ids` null while closed. */
function DeleteDialog({ ids, onClose, onDeleted }) {
  const remove = useDeleteNotifications();
  const toast = useToast();
  const count = ids?.length ?? 0;
  const one = count === 1;

  return (
    <ConfirmDialog
      title={one ? 'Delete this notification?' : `Delete ${inWords(count)}?`}
      message="It only leaves your list. What it was about stays as it is."
      confirmLabel={one ? 'Delete it' : `Delete ${inWords(count)}`}
      tone="danger"
      isOpen={ids !== null}
      onOpenChange={(open) => !open && onClose()}
      onConfirm={async () => {
        try {
          await remove.mutateAsync(ids);
        } catch (error) {
          toast.error(errorMessage(error));
          throw error; // keeps the dialog open
        }
        toast.success(`${inWords(count)} deleted.`);
        onDeleted();
      }}
    />
  );
}

/**
 * Someone's notifications under the day each came (phase Q): each opens what
 * it's about and is marked read; a menu and tick boxes mark them read or
 * unread and delete them. Ticks clear whenever the list changes (`key` from
 * the page), so nothing hidden is ever acted on.
 * @param {{ rows: object[], timeZone: string }} props
 */
export function NotificationList({ rows, timeZone }) {
  const headingId = useId();
  const toast = useToast();
  const markRead = useMarkRead();
  const markUnread = useMarkUnread();
  const [selected, setSelected] = useState(() => new Set());
  const [deleting, setDeleting] = useState(null);
  // One that has gone since (read in the Unread tab, deleted) is no longer ticked.
  const ticked = rows.filter((row) => selected.has(row.id)).map((row) => row.id);

  const tick = (id, on) =>
    setSelected((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  const mark = (change, ids, done) =>
    change.mutate(ids, {
      onSuccess: () => {
        setSelected(new Set());
        if (done) toast.success(done);
      },
      onError: (error) => toast.error(errorMessage(error)),
    });

  const actions = (row) => [
    row.read_at === null
      ? { id: 'read', label: 'Mark as read', icon: MailOpen, onAction: () => mark(markRead, [row.id]) }
      : { id: 'unread', label: 'Mark as unread', icon: Mail, onAction: () => mark(markUnread, [row.id]) },
    { id: 'delete', label: 'Delete', icon: Trash2, tone: 'danger', onAction: () => setDeleting([row.id]) },
  ];

  return (
    <>
      <SelectionBar
        label="Selected notifications"
        standalone
        onPage={tickedOnPage(rows, (row) => selected.has(row.id))}
        onSelectPage={(on) => setSelected(on ? new Set(rows.map((row) => row.id)) : new Set())}
        selected={ticked.length > 0 ? inWords(ticked.length) : null}
        onClear={() => setSelected(new Set())}
      >
        <Button size="sm" onClick={() => mark(markRead, ticked, `${inWords(ticked.length)} marked as read.`)} loading={markRead.isPending}>
          <MailOpen className="size-4" aria-hidden="true" />
          Mark as read
        </Button>
        <Button size="sm" variant="secondary" onClick={() => mark(markUnread, ticked, `${inWords(ticked.length)} marked as unread.`)} loading={markUnread.isPending}>
          <Mail className="size-4" aria-hidden="true" />
          Mark as unread
        </Button>
        <Button size="sm" variant="secondary" onClick={() => setDeleting(ticked)}>
          <Trash2 className="size-4" aria-hidden="true" />
          Delete
        </Button>
      </SelectionBar>
      <div className="mt-5 flex flex-col gap-5">
        {byDay(rows, timeZone).map((day) => (
          <section key={day.date} aria-labelledby={`${headingId}-${day.date}`}>
            <h2 id={`${headingId}-${day.date}`} className={DAY}>
              {day.label}
            </h2>
            <ul className={LIST}>
              {day.rows.map((row) => (
                <NotificationRow
                  key={row.id}
                  notification={row}
                  timeZone={timeZone}
                  isSelected={selected.has(row.id)}
                  onSelect={(on) => tick(row.id, on)}
                  onOpen={() => row.read_at === null && markRead.mutate([row.id])}
                  actions={actions(row)}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
      <DeleteDialog
        ids={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={() => {
          setDeleting(null);
          setSelected(new Set());
        }}
      />
    </>
  );
}
