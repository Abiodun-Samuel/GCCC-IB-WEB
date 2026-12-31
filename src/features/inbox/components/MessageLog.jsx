import { ArrowDown } from 'lucide-react';
import { Fragment, useState } from 'react';
import { useSession } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { useToast } from '@/components/ui/Toast/Toast';
import { useNow } from '@/hooks/useNow';
import { errorMessage } from '@/lib/api/errorMessage';
import { todayIn } from '@/lib/format/format';
import { useChangeMessage } from '../api/useInbox';
import { dayHeading, groupByDay, seenLine } from '../utils/inbox';
import { EditMessageDialog } from './EditMessageDialog';
import { MessageItem } from './MessageItem';

/** The first message of a run by the same person, in a group. */
const startsRun = (messages, index) =>
  !messages[index].mine && messages[index - 1]?.author?.id !== messages[index].author?.id;

/**
 * A conversation's messages under the church's days, newest last, with
 * older ones on request and who has seen the last one. A `log`, so a
 * screen reader hears new messages as they come.
 * @param {{ conversation: object, messages: object[], older: { has: boolean, loading: boolean, load: () => void }, scroll: ReturnType<typeof import('../hooks/useThreadScroll').useThreadScroll>, unseen: boolean }} props
 *   `unseen`: something unread is below what's on screen, so there's a way down to it
 */
export function MessageLog({ conversation, messages, older, scroll: { ref, onScroll, toEnd }, unseen }) {
  const { me } = useSession();
  const toast = useToast();
  const change = useChangeMessage(conversation.id);
  const now = useNow();
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const timeZone = me.church.timezone;
  const today = todayIn(timeZone, new Date(now));
  const seen = seenLine(conversation.participants, messages, conversation.is_group);

  const remove = async () => {
    try {
      await change.mutateAsync({ messageId: deleting.id, body: null });
    } catch (error) {
      toast.error(errorMessage(error));
      throw error;
    }
  };

  return (
    <>
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={ref}
          onScroll={onScroll}
          role="log"
          aria-label={`Messages ${conversation.title ? 'in' : 'with'} ${conversation.name}`}
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a long conversation scrolls, and Safari reaches a scrolling box from the keyboard only when it takes focus (WCAG 2.1.1; axe scrollable-region-focusable).
          tabIndex={0}
          className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4 [overflow-anchor:none] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
        >
          {older.has && (
            <Button variant="secondary" size="sm" className="shrink-0 self-center" loading={older.loading} onClick={older.load}>
              Show older messages
            </Button>
          )}
          {groupByDay(messages, timeZone).map((group) => (
            <Fragment key={group.day}>
              <h3 className="text-center text-caption font-medium text-ink-muted">{dayHeading(group.day, today)}</h3>
              <ul className="flex flex-col gap-3">
                {group.messages.map((message, index) => (
                  <MessageItem
                    key={message.id}
                    message={message}
                    isGroup={conversation.is_group}
                    showAuthor={conversation.is_group && startsRun(group.messages, index)}
                    timeZone={timeZone}
                    editable={conversation.can.send}
                    onEdit={setEditing}
                    onDelete={setDeleting}
                  />
                ))}
              </ul>
            </Fragment>
          ))}
          {seen && <p className="-mt-2 text-right text-caption text-ink-muted">{seen}</p>}
        </div>
        {unseen && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2">
            {/* Bordered, not the action colour: it often lies over the viewer's own messages, which are. */}
            <Button variant="secondary" size="sm" className="shadow-lg" onClick={toEnd}>
              <ArrowDown className="size-4" aria-hidden="true" />
              New messages
            </Button>
          </div>
        )}
      </div>
      {editing && (
        <EditMessageDialog conversationId={conversation.id} message={editing} onClose={() => setEditing(null)} />
      )}
      <ConfirmDialog
        title="Delete this message?"
        message="Its words are erased for everyone. The others will see that a message was deleted."
        confirmLabel="Delete"
        tone="danger"
        onConfirm={remove}
        isOpen={deleting !== null}
        onOpenChange={(isOpen) => !isOpen && setDeleting(null)}
      />
    </>
  );
}
