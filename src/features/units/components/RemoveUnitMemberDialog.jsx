import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { plural } from '@/lib/format/format';
import { useRemoveUnitMember } from '../api/useUnitMembers';

/** What leaving the unit changes for them, in words. */
function leavingMessage(unit, member) {
  if (unit.kind !== 'follow_up') return 'They can be added again later.';
  const open = member.open_people_count ?? 0;
  // Their people stay assigned to them (phase B): a leader reassigns them when ready.
  return open > 0
    ? `They’ll stop adding people. Their ${plural(open, 'open person stays', 'open people stay')} with them until someone reassigns them.`
    : 'They’ll stop adding people.';
}

/**
 * Takes someone out of a unit, after asking (2E, ADR 0022). Someone leaving
 * the Follow-up unit keeps the people assigned to them (phase B).
 * Mount it only while it's open.
 * @param {{
 *   unit: { id: string, name: string, kind: string | null },
 *   member: { id: string, name: string, open_people_count?: number },
 *   onClose: () => void,
 * }} props
 */
export function RemoveUnitMemberDialog({ unit, member, onClose }) {
  const toast = useToast();
  const remove = useRemoveUnitMember(unit.id);

  return (
    <ConfirmDialog
      isOpen
      onOpenChange={(open) => !open && onClose()}
      title={`Remove ${member.name} from ${unit.name}?`}
      message={leavingMessage(unit, member)}
      confirmLabel="Remove"
      tone="danger"
      onConfirm={() =>
        remove.mutateAsync(member.id).then(
          () => {
            toast.success(`${member.name} removed from ${unit.name}`);
            onClose();
          },
          (error) => {
            toast.error(errorMessage(error));
            throw error; // keeps the dialog open to try again
          },
        )
      }
    />
  );
}
