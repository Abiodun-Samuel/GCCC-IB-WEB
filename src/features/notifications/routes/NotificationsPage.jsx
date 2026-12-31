import { Bell, BellOff, MailOpen, SlidersHorizontal, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router';
import { useSession } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { Pagination } from '@/components/ui/Pagination/Pagination';
import { Select } from '@/components/ui/Select/Select';
import { TabLabel } from '@/components/ui/Tabs/TabLabel';
import { Tabs } from '@/components/ui/Tabs/Tabs';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { couldNotLoad } from '@/lib/api/queries';
import { useDeleteReadNotifications, useMarkAllRead, useNotificationList, useUnreadCount } from '../api/useNotifications';
import { NotificationList, NotificationListSkeleton } from '../components/NotificationList';
import { ANY_GROUP, groupOptions, isGroup } from '../utils/groups';

const ALL = 'all';
const UNREAD = 'unread';

/** The tab, kind and page, kept in the address so the back button and a link keep them. */
function useListParams() {
  const [params, setParams] = useSearchParams();
  const state = {
    state: params.get('state') === UNREAD ? UNREAD : ALL,
    group: isGroup(params.get('group')) ? params.get('group') : ANY_GROUP,
    page: Number(params.get('page')) || 1,
  };
  const next = (key, value, current = params) => {
    const changed = new URLSearchParams(current);
    if (value === 'all' || value === 1) changed.delete(key);
    else changed.set(key, String(value));
    // Another tab or kind starts from its first page.
    if (key !== 'page') changed.delete('page');
    return changed;
  };
  const set = (key) => (value) => setParams((current) => next(key, value, current), { replace: true });

  return { state, set, searchFor: (page) => `?${next('page', page)}` };
}

/** Why a tab has nothing in it. */
function Nothing({ state, group }) {
  if (group !== ANY_GROUP) return <EmptyState icon={Bell} title="None of this kind" description="Choose another kind, or every kind." />;
  if (state === UNREAD) return <EmptyState icon={MailOpen} title="You’re all caught up" description="Nothing is unread. The ones you’ve read are under All." />;
  return <EmptyState icon={BellOff} title="No notifications yet" description="When something concerns you, it shows here and in the bell." />;
}

/** Everything at once: all marked read, and all that were read deleted (after asking). */
function WholeList({ unread }) {
  const toast = useToast();
  const markAll = useMarkAllRead();
  const deleteRead = useDeleteReadNotifications();
  const [asking, setAsking] = useState(false);

  return (
    <div className="flex flex-wrap gap-3 *:grow sm:*:grow-0">
      <Button
        variant="secondary"
        disabled={unread === 0}
        loading={markAll.isPending}
        onClick={() =>
          markAll.mutate(undefined, {
            onSuccess: () => toast.success('All marked as read.'),
            onError: (error) => toast.error(errorMessage(error)),
          })
        }
      >
        <MailOpen className="size-4" aria-hidden="true" />
        Mark all as read
      </Button>
      <Button variant="secondary" onClick={() => setAsking(true)}>
        <Trash2 className="size-4" aria-hidden="true" />
        Delete read
      </Button>
      <ConfirmDialog
        title="Delete every notification you’ve read?"
        message="They leave your list, on every page. The unread ones stay."
        confirmLabel="Delete them"
        tone="danger"
        isOpen={asking}
        onOpenChange={setAsking}
        onConfirm={async () => {
          try {
            await deleteRead.mutateAsync();
          } catch (error) {
            toast.error(errorMessage(error));
            throw error; // keeps the dialog open
          }
          toast.success('The ones you’d read are deleted.');
        }}
      />
    </div>
  );
}

/**
 * Notifications (phase Q): everything the bell holds, for everyone signed
 * in. All of them or only the unread, by kind, under the day they came;
 * opened, marked read or unread, and deleted, one or many at a time.
 */
export function NotificationsPage() {
  const { me } = useSession();
  const timeZone = me.church.timezone;
  const { state, set, searchFor } = useListParams();
  const unread = useUnreadCount().data ?? 0;
  const list = useNotificationList({
    state: state.state === UNREAD ? UNREAD : undefined,
    group: state.group === ANY_GROUP ? undefined : state.group,
    page: state.page === 1 ? undefined : state.page,
  });
  const none = list.data?.meta.total === 0;

  let content;
  if (list.isPending) content = <NotificationListSkeleton />;
  else if (couldNotLoad(list)) content = <ErrorState error={list.error} onRetry={() => list.refetch()} />;
  else if (none) content = <Nothing state={state.state} group={state.group} />;
  else if (list.data.data.length === 0)
    // Every one on this page was just deleted or read: back to the last page with any.
    content = <Navigate replace to={{ search: searchFor(list.data.meta.last_page) }} />;
  else
    content = (
      <>
        {/* Another tab, kind or page starts with nothing ticked. */}
        <NotificationList key={JSON.stringify(state)} rows={list.data.data} timeZone={timeZone} />
        <Pagination meta={list.data.meta} onPageChange={set('page')} />
      </>
    );

  const panel = (
    <>
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <Select label="Kind" options={groupOptions(me)} value={state.group} onChange={set('group')} className="sm:w-64" />
        {!none && <WholeList unread={unread} />}
      </div>
      {content}
    </>
  );

  return (
    <>
      <PageHeader
        title="Notifications"
        icon={Bell}
        description="What has happened that concerns you, newest first."
        actions={
          <Link to="/dashboard/profile#email-notifications" variant="button" buttonVariant="secondary">
            <SlidersHorizontal className="size-4" aria-hidden="true" />
            Choose what you get
          </Link>
        }
      />
      <Tabs
        label="Notifications"
        selectedKey={state.state}
        onSelectionChange={set('state')}
        items={[
          { id: ALL, label: 'All', content: panel },
          { id: UNREAD, label: <TabLabel label="Unread" count={unread} noun="unread" />, content: panel },
        ]}
      />
    </>
  );
}
