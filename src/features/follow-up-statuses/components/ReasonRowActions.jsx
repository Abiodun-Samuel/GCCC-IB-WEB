import { ArchiveRestore, ArrowDown, ArrowUp, Archive, Pencil } from 'lucide-react';
import { useState } from 'react';
import { RowActions } from '@/components/ui/RowActions/RowActions';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { useOrderStopReasons, useSaveStopReason } from '../api/useStatusSettings';
import { ReasonDialog } from './ReasonDialog';

/**
 * A stop reason's actions (phase M): Edit its words; Move up or down (not
 * past either end); Retire it, unless it records someone declining, or
 * Restore it once retired.
 * @param {{ reason: { id: string, label: string, active: boolean, can: { retire: boolean } }, order: string[] }} props
 *   `order` is every reason's id, first to last, as the page shows them.
 */
export function ReasonRowActions({ reason, order }) {
  const toast = useToast();
  const save = useSaveStopReason();
  const reorder = useOrderStopReasons();
  const [editing, setEditing] = useState(false);
  const place = order.indexOf(reason.id);
  const failed = { onError: (error) => toast.error(errorMessage(error)) };

  const move = (by) => {
    const ids = [...order];
    [ids[place], ids[place + by]] = [ids[place + by], ids[place]];
    reorder.mutate(ids, failed);
  };
  const setActive = (active) =>
    save.mutate(
      { id: reason.id, body: { active } },
      { ...failed, onSuccess: () => toast.success(`${reason.label} ${active ? 'restored' : 'retired'}`) },
    );

  const items = [
    { id: 'edit', label: 'Edit', icon: Pencil, onAction: () => setEditing(true) },
    ...(place > 0 ? [{ id: 'up', label: 'Move up', icon: ArrowUp, onAction: () => move(-1) }] : []),
    ...(place < order.length - 1 ? [{ id: 'down', label: 'Move down', icon: ArrowDown, onAction: () => move(1) }] : []),
    ...(!reason.active
      ? [{ id: 'restore', label: 'Restore', icon: ArchiveRestore, onAction: () => setActive(true) }]
      : reason.can.retire
        ? [{ id: 'retire', label: 'Retire', icon: Archive, onAction: () => setActive(false) }]
        : []),
  ];

  return (
    <>
      <RowActions label={`Actions for ${reason.label}`} items={items} />
      {editing && <ReasonDialog reason={reason} onClose={() => setEditing(false)} />}
    </>
  );
}
