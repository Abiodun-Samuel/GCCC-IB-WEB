import { Bell } from 'lucide-react';
import { useState } from 'react';
import { Dialog, DialogTrigger, Heading, Popover } from 'react-aria-components';
import { CONTROL_OPEN_CLASSES, HeaderControl } from '@/app/layouts/shell/HeaderControl';
import { useSession } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { POPOVER_SURFACE, TOUCH_HEIGHT } from '@/components/ui/controlSize';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { RelativeTime } from '@/components/ui/RelativeTime/RelativeTime';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { couldNotLoad } from '@/lib/api/queries';
import { badgeCount } from '@/lib/format/format';
import { cn } from '@/lib/cn';
import { useMarkAllRead, useMarkRead, useNotifications, useUnreadCount } from '../api/useNotifications';

/** A row: the unread dot, then the words over when it came. At least a control's height on touch. */
const ROW = `flex gap-3 rounded-inner px-3 py-2.5 ${TOUCH_HEIGHT}`;
const DOT = 'mt-1.5 size-2 shrink-0 rounded-full';

/**
 * One notification: a link to its page. Choosing it marks it read (if it
 * isn't) and closes the bell. Unread ones are bold with a dot, and say
 * "Unread" in words.
 */
function NotificationRow({ notification, timeZone, onChoose }) {
  const unread = notification.read_at === null;

  return (
    <li>
      <Link
        to={notification.to}
        onClick={() => onChoose(notification)}
        className={cn(
          ROW,
          'text-ink no-underline hover:bg-surface-muted hover:text-ink focus-visible:bg-surface-muted',
        )}
      >
        <span aria-hidden="true" className={cn(DOT, unread ? 'bg-action' : 'bg-transparent')} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className={cn('text-ui wrap-break-word', unread ? 'font-semibold' : 'font-normal')}>
            {notification.text}
          </span>
          <span className="text-caption font-normal text-ink-muted">
            <RelativeTime iso={notification.created_at} timeZone={timeZone} />
            {unread && <span className="sr-only">, Unread</span>}
          </span>
        </span>
      </Link>
    </li>
  );
}

/** While the list loads: three rows of the same shape. */
function NotificationsSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col">
      {[0, 1, 2].map((row) => (
        <div key={row} data-skeleton-notification="" className={ROW}>
          <Skeleton data-skeleton-dot="" className={DOT} />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-3.5 w-20" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** The open bell: a heading with Mark all as read, the latest 20, then the way to all of them. */
function NotificationsPanel({ unreadCount, onClose }) {
  const { me } = useSession();
  const list = useNotifications({ enabled: true });
  const markRead = useMarkRead();
  const markAllRead = useMarkAllRead();

  const onChoose = (notification) => {
    if (notification.read_at === null) markRead.mutate([notification.id]);
    onClose();
  };

  let content;
  if (list.isPending) content = <NotificationsSkeleton />;
  else if (couldNotLoad(list)) content = <ErrorState error={list.error} onRetry={() => list.refetch()} />;
  else if (list.data.length === 0)
    content = <p className="px-3 py-6 text-center text-ui text-ink-muted">No notifications yet.</p>;
  else {
    content = (
      <ul className="flex flex-col">
        {list.data.map((notification) => (
          <NotificationRow
            key={notification.id}
            notification={notification}
            timeZone={me.church.timezone}
            onChoose={onChoose}
          />
        ))}
      </ul>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 pt-1 pb-2.5">
        <Heading slot="title" className="text-ui font-semibold text-ink">
          Notifications
        </Heading>
        {unreadCount > 0 && (
          <Button
            variant="ghost"
            size="xs"
            loading={markAllRead.isPending}
            onClick={() => markAllRead.mutate()}
          >
            Mark all as read
          </Button>
        )}
      </div>
      <div className="max-h-[min(28rem,60dvh)] overflow-y-auto py-1.5">{content}</div>
      <div className="border-t border-line pt-1.5">
        <Link to="/dashboard/notifications" onClick={onClose} variant="button" buttonVariant="ghost" className="w-full">
          See all notifications
        </Link>
      </div>
    </>
  );
}

/**
 * The bell in the header for church staff (round 3A): how many
 * notifications are unread, asked every minute, and the latest 20 when
 * opened. Choosing one marks it read and goes to its page; the rest are on
 * the Notifications page (phase Q).
 */
export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const unread = useUnreadCount();
  const count = unread.data ?? 0;

  return (
    <DialogTrigger isOpen={open} onOpenChange={setOpen}>
      <HeaderControl
        label={count > 0 ? `Notifications, ${count} unread` : 'Notifications'}
        badge={count > 0 ? badgeCount(count) : undefined}
        className={CONTROL_OPEN_CLASSES}
      >
        <Bell />
      </HeaderControl>
      <Popover
        placement="bottom end"
        offset={10}
        className={cn(
          POPOVER_SURFACE,
          'w-[min(24rem,calc(100vw-1.5rem))] p-1.5 outline-none data-[entering]:animate-fade-in',
        )}
      >
        <Dialog className="outline-none">
          <NotificationsPanel unreadCount={count} onClose={() => setOpen(false)} />
        </Dialog>
      </Popover>
    </DialogTrigger>
  );
}
