import { UsersRound } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar/Avatar';
import { IconBadge } from '@/components/ui/IconBadge/IconBadge';

/**
 * A conversation's picture, beside its name: the other person's, or a group's icon.
 * @param {{ name: string, isGroup: boolean, src?: string | null }} props
 */
export function ConversationAvatar({ name, isGroup, src }) {
  return isGroup ? <IconBadge icon={UsersRound} shape="round" size="sm" /> : <Avatar name={name} src={src} size="sm" />;
}
