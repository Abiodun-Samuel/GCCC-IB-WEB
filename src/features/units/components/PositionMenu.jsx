import { Crown, Trash2, UserRound, UserRoundCog } from 'lucide-react';
import { POSITION_LABELS } from '@/app/session';
import { RowActions } from '@/components/ui/RowActions/RowActions';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { useSetUnitMember } from '../api/useUnitMembers';

const MOVES = [
  { position: 'leader', label: 'Make leader', icon: Crown },
  { position: 'assistant', label: 'Make assistant leader', icon: UserRoundCog },
  { position: 'member', label: 'Make member', icon: UserRound },
];

/** "Ada Obi is now a leader." */
const nowSentence = (name, position) => {
  const label = POSITION_LABELS[position].toLowerCase();
  return `${name} is now ${/^[aeiou]/.test(label) ? 'an' : 'a'} ${label}.`;
};

/**
 * A unit member's row actions (2E, ADR 0022). The admin moves anyone to
 * another place and removes anyone; a unit's leaders remove plain members
 * only. Nothing shows when the viewer can do nothing to them.
 * @param {{
 *   unit: { id: string, can: { manage: boolean, appoint: boolean } },
 *   member: { id: string, name: string, position: string },
 *   onRemove: () => void,
 * }} props
 */
export function PositionMenu({ unit, member, onRemove }) {
  const toast = useToast();
  const setPosition = useSetUnitMember(unit.id);
  const canRemove = unit.can.appoint || (unit.can.manage && member.position === 'member');

  const moveTo = (position) =>
    setPosition.mutate(
      { userId: member.id, position },
      {
        onSuccess: () => toast.success(nowSentence(member.name, position)),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );

  const items = [
    ...(unit.can.appoint
      ? MOVES.filter((move) => move.position !== member.position).map((move) => ({
          id: move.position,
          label: move.label,
          icon: move.icon,
          onAction: () => moveTo(move.position),
        }))
      : []),
    ...(canRemove ? [{ id: 'remove', label: 'Remove from unit', icon: Trash2, tone: 'danger', onAction: onRemove }] : []),
  ];

  return <RowActions label={`Actions for ${member.name}`} items={items} />;
}
