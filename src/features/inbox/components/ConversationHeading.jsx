import { Archive, ArchiveRestore, Bell, BellOff, LogOut, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { RowActions } from '@/components/ui/RowActions/RowActions';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { useConversationChoice } from '../api/useInbox';
import { peopleLine } from '../utils/inbox';
import { ConversationAvatar } from './ConversationAvatar';
import { PeopleDialog } from './PeopleDialog';

const INBOX = '/dashboard/inbox';

/**
 * Who an open conversation is with, and the viewer's own choices about it:
 * mute, archive, and leaving a group. On phones the picture, a decoration,
 * leaves its room to the name.
 * @param {{ conversation: object }} props
 */
export function ConversationHeading({ conversation }) {
  const { id, name, is_group: isGroup, participants, muted, archived } = conversation;
  const navigate = useNavigate();
  const toast = useToast();
  const choice = useConversationChoice(id);
  const [showPeople, setShowPeople] = useState(false);
  const [leaving, setLeaving] = useState(false);

  /** Makes a choice and says it's done; a failure is said too, and thrown for the dialog that asked. */
  const choose = async (what, done, body) => {
    try {
      await choice.mutateAsync({ choice: what, body });
      toast.success(done);
    } catch (error) {
      toast.error(errorMessage(error));
      throw error;
    }
  };
  const quietly = (promise, then) => promise.then(then, () => {});

  const items = [
    ...(isGroup ? [{ id: 'people', label: 'See who’s in it', icon: UsersRound, onAction: () => setShowPeople(true) }] : []),
    {
      id: 'mute',
      label: muted ? 'Unmute' : 'Mute',
      icon: muted ? Bell : BellOff,
      onAction: () => quietly(choose('mute', muted ? `Unmuted ${name}` : `Muted ${name}: no bell or emails`, { muted: !muted })),
    },
    archived
      ? {
          id: 'unarchive',
          label: 'Move to inbox',
          icon: ArchiveRestore,
          onAction: () => quietly(choose('unarchive', 'Moved to your inbox')),
        }
      : {
          id: 'archive',
          label: 'Archive',
          icon: Archive,
          onAction: () => quietly(choose('archive', 'Archived until someone writes in it again'), () => navigate(INBOX)),
        },
    ...(conversation.can.leave
      ? [{ id: 'leave', label: 'Leave the group', icon: LogOut, tone: 'danger', onAction: () => setLeaving(true) }]
      : []),
  ];

  const other = participants.find((person) => !person.me);

  return (
    <>
      <span className="shrink-0 max-sm:hidden">
        <ConversationAvatar name={name} isGroup={isGroup} src={other?.avatar_url} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <h2 className="text-section font-semibold break-words text-ink">{name}</h2>
        {isGroup && <p className="text-caption break-words text-ink-muted">{peopleLine(participants)}</p>}
        {muted && (
          <p className="flex items-center gap-1 text-caption text-ink-muted">
            <BellOff className="size-3.5" aria-hidden="true" />
            Muted
          </p>
        )}
      </div>
      <RowActions label={`Options for ${name}`} items={items} />
      {showPeople && <PeopleDialog name={name} people={participants} onClose={() => setShowPeople(false)} />}
      <ConfirmDialog
        title={`Leave ${name}?`}
        message="You’ll lose the conversation and can’t come back to it yourself. The others keep it."
        confirmLabel="Leave"
        tone="danger"
        onConfirm={() => choose('leave', `You left ${name}`).then(() => navigate(INBOX))}
        isOpen={leaving}
        onOpenChange={setLeaving}
      />
    </>
  );
}
