import { Pencil, Trash2 } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar/Avatar';
import { RowActions } from '@/components/ui/RowActions/RowActions';
import { cn } from '@/lib/cn';
import { timeOf } from '../utils/inbox';

/**
 * One message: the viewer's own on the right in the action colour, anyone
 * else's on the left, named in a group. A deleted one keeps its place
 * without its words. The sender's menu shows while they may still change it.
 * @param {{ message: object, isGroup: boolean, showAuthor: boolean, timeZone: string, editable: boolean, onEdit: (message: object) => void, onDelete: (message: object) => void }} props
 *   `showAuthor`: the first of a run by the same person in a group;
 *   `editable`: the conversation still takes new words (a closed one only lets them be deleted)
 */
export function MessageItem({ message, isGroup, showAuthor, timeZone, editable, onEdit, onDelete }) {
  const { mine, deleted, body, author, sent_at: sentAt, edited_at: editedAt } = message;
  const name = author?.name ?? 'Someone';
  const time = timeOf(sentAt, timeZone);

  return (
    <li className={cn('flex gap-2', mine ? 'justify-end' : 'justify-start')}>
      {isGroup && !mine && (
        <span className="w-7 shrink-0">{showAuthor && <Avatar name={name} src={author?.avatar_url} size="xs" />}</span>
      )}
      <div className={cn('flex max-w-[85%] min-w-0 flex-col gap-1 sm:max-w-[75%]', mine ? 'items-end' : 'items-start')}>
        <span className={showAuthor ? 'text-caption font-semibold text-ink' : 'sr-only'}>{mine ? 'You' : name}</span>
        <p
          className={cn(
            'rounded-control px-3.5 py-2 text-ui wrap-anywhere whitespace-pre-wrap',
            deleted && 'border border-line text-ink-muted italic',
            !deleted && (mine ? 'bg-action text-on-action' : 'bg-surface-muted text-ink'),
          )}
        >
          {deleted ? 'Message deleted' : body}
        </p>
        <div className="flex items-center gap-1 text-caption text-ink-muted">
          <span>
            <time dateTime={sentAt}>{time}</time>
            {editedAt && !deleted && ', edited'}
          </span>
          {message.can.change && (
            <RowActions
              label={`Actions for your message at ${time}`}
              items={[
                ...(editable ? [{ id: 'edit', label: 'Edit', icon: Pencil, onAction: () => onEdit(message) }] : []),
                { id: 'delete', label: 'Delete', icon: Trash2, tone: 'danger', onAction: () => onDelete(message) },
              ]}
            />
          )}
        </div>
      </div>
    </li>
  );
}
