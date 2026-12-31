import { ArrowLeft } from 'lucide-react';
import { Link } from '@/components/ui/Link/Link';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { ConversationHeading } from './ConversationHeading';

/**
 * The row over a conversation: the way back to the list (below 1024px, where
 * the list isn't beside it), then who it's with. One header stays through
 * loading, a failure and the conversation itself, so there's always a way
 * back, and a tap on it isn't lost when the conversation arrives.
 * @param {{ conversation?: object, loading: boolean }} props
 */
export function ThreadHeader({ conversation, loading }) {
  return (
    <header className="flex shrink-0 items-center gap-2 border-b border-line px-3 py-3 sm:gap-3 sm:px-4">
      <Link
        to="/dashboard/inbox"
        variant="button"
        buttonVariant="ghost"
        buttonSize="icon"
        aria-label="Back to all conversations"
        className="-ml-1 shrink-0 sm:-ml-2 lg:hidden"
      >
        <ArrowLeft className="size-5" aria-hidden="true" />
      </Link>
      {loading && (
        <div aria-hidden="true" data-skeleton-heading="" className="flex min-w-0 flex-1 items-center gap-3">
          <span className="shrink-0 max-sm:hidden">
            <Skeleton className="size-9 shrink-0 rounded-full" data-skeleton-avatar="" />
          </span>
          <Skeleton className="h-5 w-36" />
          <Skeleton control="sm" className="ml-auto w-8 shrink-0" data-skeleton-options="" />
        </div>
      )}
      {conversation && <ConversationHeading conversation={conversation} />}
    </header>
  );
}
