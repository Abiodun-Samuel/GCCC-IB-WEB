import { MessagesSquare } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { SearchInput } from '@/components/ui/SearchInput/SearchInput';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { Tabs } from '@/components/ui/Tabs/Tabs';
import { couldNotLoad } from '@/lib/api/queries';
import { useConversations } from '../api/useInbox';
import { CONVERSATION_ROW, ConversationRow } from './ConversationRow';
import { PaneMessage } from './PaneMessage';

/** While the list loads: six rows of the same shape. */
function ListSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-0.5">
      {[0, 1, 2, 3, 4, 5].map((row) => (
        <div key={row} data-skeleton-conversation="" className={CONVERSATION_ROW}>
          <Skeleton className="size-9 shrink-0 rounded-full" data-skeleton-avatar="" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex justify-between gap-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3.5 w-10" />
            </div>
            <Skeleton className="h-3.5 w-4/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Why a list has nothing in it. */
function NothingHere({ filter, search }) {
  if (search) return <p className="px-3 py-6 text-center text-ui text-ink-muted">No conversations match “{search}”.</p>;
  if (filter === 'archived') {
    return <p className="px-3 py-6 text-center text-ui text-ink-muted">Nothing archived. A conversation you archive waits here until someone writes in it again.</p>;
  }
  return (
    <PaneMessage icon={MessagesSquare} title="No conversations yet">
      Choose New message to write to someone.
    </PaneMessage>
  );
}

/** The inbox's conversations, or the archived ones, newest first. */
function Conversations({ filter, search, openId }) {
  const list = useConversations({ filter, search });

  if (list.isPending) return <ListSkeleton />;
  if (couldNotLoad(list)) return <ErrorState error={list.error} onRetry={() => list.refetch()} />;

  const conversations = list.data.pages.flatMap((page) => page.data);
  if (conversations.length === 0) return <NothingHere filter={filter} search={search} />;

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-0.5">
        {conversations.map((conversation) => (
          <ConversationRow key={conversation.id} conversation={conversation} current={conversation.id === openId} />
        ))}
      </ul>
      {list.hasNextPage && (
        <Button
          variant="secondary"
          size="sm"
          className="self-center"
          loading={list.isFetchingNextPage}
          onClick={() => list.fetchNextPage()}
        >
          Show more conversations
        </Button>
      )}
    </div>
  );
}

/**
 * The inbox's first pane: searching by name, the inbox or the archived
 * conversations, and each one's link.
 * @param {{ openId?: string }} props the conversation open beside it, if any
 */
export function ConversationList({ openId }) {
  const [filter, setFilter] = useState('inbox');
  const [search, setSearch] = useState('');
  const content = <Conversations filter={filter} search={search} openId={openId} />;

  return (
    <div className="flex flex-col gap-4">
      <div role="search" aria-label="Conversations">
        <SearchInput label="Search conversations" placeholder="Name" onSearch={setSearch} />
      </div>
      <Tabs
        fill
        label="Which conversations"
        selectedKey={filter}
        onSelectionChange={setFilter}
        items={[
          { id: 'inbox', label: 'Inbox', content },
          { id: 'archived', label: 'Archived', content },
        ]}
      />
    </div>
  );
}
