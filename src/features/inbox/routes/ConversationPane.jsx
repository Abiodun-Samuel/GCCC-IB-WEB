import { MessageCircleOff } from 'lucide-react';
import { useEffect } from 'react';
import { useParams } from 'react-router';
import { Alert } from '@/components/ui/Alert/Alert';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { isApiError } from '@/lib/api/errors';
import { couldNotLoad } from '@/lib/api/queries';
import { useConversation, useMarkConversationRead } from '../api/useInbox';
import { Composer } from '../components/Composer';
import { MessageLog } from '../components/MessageLog';
import { PaneMessage } from '../components/PaneMessage';
import { ThreadHeader } from '../components/ThreadHeader';
import { ThreadSkeleton } from '../components/ThreadSkeleton';
import { useThreadScroll } from '../hooks/useThreadScroll';
import { hasUnread } from '../utils/inbox';

/** One conversation, asked again while it's open, and marked read once its newest messages are on screen. */
function Thread({ id }) {
  const query = useConversation(id);
  const { mutate: markRead } = useMarkConversationRead(id);
  const unread = query.data ? hasUnread(query.data) : false;
  const scroll = useThreadScroll(query.data?.messages);
  const seen = unread && scroll.atEnd;

  // Asked on each answer that still holds something unread, so one that failed is tried again.
  useEffect(() => {
    if (seen) markRead();
  }, [seen, query.dataUpdatedAt, markRead]);

  const failed = couldNotLoad(query);
  if (failed && isApiError(query.error) && query.error.status === 404) {
    return (
      <PaneMessage
        icon={MessageCircleOff}
        title="This conversation isn’t available"
        action={
          <Link to="/dashboard/inbox" variant="button" buttonVariant="secondary">
            Go to your inbox
          </Link>
        }
      >
        It may not exist, or you’re no longer in it.
      </PaneMessage>
    );
  }

  const { conversation, messages } = query.data ?? {};

  return (
    <>
      <ThreadHeader conversation={conversation} loading={query.isPending} />
      {query.isPending && <ThreadSkeleton />}
      {failed && (
        <div className="p-4">
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        </div>
      )}
      {conversation && (
        <>
          <MessageLog
            conversation={conversation}
            messages={messages}
            older={{ has: query.hasNextPage, loading: query.isFetchingNextPage, load: () => query.fetchNextPage() }}
            scroll={scroll}
            unseen={unread && !scroll.atEnd}
          />
          {conversation.can.send ? (
            <Composer conversation={conversation} />
          ) : (
            <div className="shrink-0 border-t border-line px-4 py-3">
              <Alert title="You can’t write in this conversation any more.">Choose New message to write to someone else.</Alert>
            </div>
          )}
        </>
      )}
    </>
  );
}

/** The inbox's second pane with a conversation open (phase M). Each one starts afresh: its scroll place, what's being written. */
export function ConversationPane() {
  const { id } = useParams();
  return <Thread key={id} id={id} />;
}
