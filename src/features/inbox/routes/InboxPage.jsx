import { MessagesSquare, SquarePen } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Outlet, useMatch } from 'react-router';
import { Button } from '@/components/ui/Button/Button';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { cn } from '@/lib/cn';
import { ConversationList } from '../components/ConversationList';
import { NewConversationDialog } from '../components/NewConversationDialog';

/** An open conversation fills the screen under the app's header; beside the list from 1024px, under the page's too. */
const OPEN_HEIGHT = 'h-[calc(100dvh-7rem)] min-h-96';
const BESIDE_HEIGHT = 'lg:h-[calc(100dvh-15rem)] lg:min-h-120';

/**
 * Messages between accounts (phase M, item 5), for everyone signed in: the
 * conversations, and the open one beside them. On narrow screens one pane
 * shows at a time, and an open conversation takes the page's heading's room
 * (the heading stays for assistive technology).
 */
export function InboxPage() {
  const openId = useMatch('/dashboard/inbox/:id')?.params.id;
  const [writing, setWriting] = useState(false);
  const list = useRef(null);
  const thread = useRef(null);
  const shown = useRef(openId);

  // Opening or leaving a conversation moves the keyboard to the pane that shows it: on a
  // phone the one that was chosen from is gone.
  useEffect(() => {
    if (shown.current === openId) return;
    shown.current = openId;
    (openId ? thread : list).current?.focus({ preventScroll: true });
  }, [openId]);

  return (
    <>
      <div className={cn(openId && 'max-lg:sr-only')}>
        <PageHeader icon={MessagesSquare} title="Inbox" description="Messages between you and others in the church." />
      </div>
      <div
        className={cn(
          'grid grid-rows-[minmax(0,1fr)] overflow-hidden rounded-control border border-line bg-surface lg:grid-cols-[20rem_minmax(0,1fr)]',
          openId && OPEN_HEIGHT,
          BESIDE_HEIGHT,
        )}
      >
        <section
          ref={list}
          tabIndex={-1}
          aria-label="Conversations"
          className={cn('min-h-0 min-w-0 flex-col gap-4 overflow-y-auto p-4 outline-none lg:flex lg:border-r lg:border-line', openId ? 'hidden' : 'flex')}
        >
          <Button onClick={() => setWriting(true)} className="w-full">
            <SquarePen className="size-4" aria-hidden="true" />
            New message
          </Button>
          <ConversationList openId={openId} />
        </section>
        <section
          ref={thread}
          tabIndex={-1}
          aria-label="Conversation"
          className={cn('min-h-0 min-w-0 flex-col outline-none lg:flex', openId ? 'flex' : 'hidden')}
        >
          <Outlet />
        </section>
      </div>
      {writing && <NewConversationDialog onClose={() => setWriting(false)} />}
    </>
  );
}
