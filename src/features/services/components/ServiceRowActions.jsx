import { Archive, ArchiveRestore, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { RowActions } from '@/components/ui/RowActions/RowActions';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { useDeleteService, useSaveService } from '../api/useServices';
import { ServiceDialog } from './ServiceDialog';

/**
 * A service's actions (phase D, phase O): Edit; Archive or Restore a weekly
 * one (what was recorded for it stays); Delete one nothing was recorded for.
 * @param {{ service: { id: string, name: string, kind: string, archived: boolean, can: { delete: boolean } }, timeZone: string }} props
 */
export function ServiceRowActions({ service, timeZone }) {
  const toast = useToast();
  const save = useSaveService();
  const remove = useDeleteService();
  const [open, setOpen] = useState(null);
  const failed = (error) => {
    toast.error(errorMessage(error));
    throw error;
  };

  const items = [
    { id: 'edit', label: 'Edit', icon: Pencil, onAction: () => setOpen('edit') },
    ...(service.kind === 'weekly'
      ? [
          service.archived
            ? { id: 'restore', label: 'Restore', icon: ArchiveRestore, onAction: () => setOpen('restore') }
            : { id: 'archive', label: 'Archive', icon: Archive, onAction: () => setOpen('archive') },
        ]
      : []),
    ...(service.can.delete
      ? [{ id: 'delete', label: 'Delete', icon: Trash2, tone: 'danger', onAction: () => setOpen('delete') }]
      : []),
  ];
  const archive = (archived) =>
    save
      .mutateAsync({ id: service.id, body: { archived } })
      .then(() => toast.success(archived ? 'Service archived' : 'Service restored'), failed);

  return (
    <>
      <RowActions label={`Actions for ${service.name}`} items={items} />
      {open === 'edit' && (
        <ServiceDialog service={service} timeZone={timeZone} onClose={() => setOpen(null)} />
      )}
      <ConfirmDialog
        isOpen={open === 'archive' || open === 'restore'}
        onOpenChange={(isOpen) => !isOpen && setOpen(null)}
        title={open === 'restore' ? `Restore ${service.name}?` : `Archive ${service.name}?`}
        message={
          open === 'restore'
            ? 'It can be chosen again when attendance or a visit is recorded.'
            : 'It won’t be offered when attendance or a visit is recorded. What was recorded for it stays.'
        }
        confirmLabel={open === 'restore' ? 'Restore service' : 'Archive service'}
        onConfirm={() => archive(open === 'archive')}
      />
      <ConfirmDialog
        isOpen={open === 'delete'}
        onOpenChange={(isOpen) => !isOpen && setOpen(null)}
        title={`Delete ${service.name}?`}
        message="Nothing was recorded for it. This can’t be undone."
        confirmLabel="Delete service"
        tone="danger"
        onConfirm={() => remove.mutateAsync(service.id).then(() => toast.success('Service deleted'), failed)}
      />
    </>
  );
}
