import { BellOff } from 'lucide-react';
import { useSession } from '@/app/session';
import { Link } from '@/components/ui/Link/Link';
import { useNow } from '@/hooks/useNow';
import { cn } from '@/lib/cn';
import { badgeCount } from '@/lib/format/format';
import { listTime, previewOf } from '../utils/inbox';
import { ConversationAvatar } from './ConversationAvatar';

/** A row of the list, also while it loads: the picture, then the name over the last message. */
export const CONVERSATION_ROW = 'flex items-center gap-3 rounded-inner px-3 py-2.5';

/**
 * A conversation in the list, linking to it: who it's with, its last
 * message in short and when, how many are unread and whether it's muted.
 * @param {{ conversation: object, current: boolean }} props `current`: it's the one open beside the list
 */
export function ConversationRow({ conversation, current }) {
  const { me } = useSession();
  const now = useNow();
  const { id, name, is_group: isGroup, participants, last_message: last, unread_count: unread, muted } = conversation;

  return (
    <li>
      <Link
        to={`/dashboard/inbox/${id}`}
        aria-current={current ? 'page' : undefined}
        className={cn(
          CONVERSATION_ROW,
          'font-normal text-ink no-underline focus-visible:outline-2 focus-visible:outline-focus',
          current ? 'bg-accent-soft' : 'hover:bg-surface-muted',
        )}
      >
        <ConversationAvatar name={name} isGroup={isGroup} src={participants[0]?.avatar_url} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-baseline gap-2">
            <span className={cn('min-w-0 flex-1 truncate text-ui', unread > 0 ? 'font-semibold' : 'font-medium')}>{name}</span>
            {last && (
              <time dateTime={last.sent_at} className="shrink-0 text-caption text-ink-muted">
                {listTime(last.sent_at, me.church.timezone, new Date(now))}
              </time>
            )}
          </span>
          <span className="flex items-center gap-2">
            <span
              className={cn(
                'min-w-0 flex-1 truncate text-caption',
                unread > 0 ? 'font-medium text-ink' : 'text-ink-muted',
                last?.deleted && 'italic',
              )}
            >
              {previewOf(last, isGroup)}
            </span>
            {muted && (
              <>
                <BellOff className="size-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
                <span className="sr-only">Muted</span>
              </>
            )}
            {unread > 0 && (
              <>
                <span
                  aria-hidden="true"
                  className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-action px-1.5 text-micro font-semibold text-on-action"
                >
                  {badgeCount(unread)}
                </span>
                <span className="sr-only">{unread} unread</span>
              </>
            )}
          </span>
        </span>
      </Link>
    </li>
  );
}
