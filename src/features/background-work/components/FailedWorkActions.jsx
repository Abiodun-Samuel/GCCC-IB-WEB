import { RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { RowActions } from '@/components/ui/RowActions/RowActions';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { useDeleteFailedWork, useRetryFailedWork } from '../api/useBackgroundWork';

/**
 * A piece of failed work's actions: Retry at once, or Delete after a check,
 * as it's never tried again.
 * @param {{ work: { id: string, name: string } }} props
 */
export function FailedWorkActions({ work }) {
  const toast = useToast();
  const retry = useRetryFailedWork();
  const remove = useDeleteFailedWork();
  const [asking, setAsking] = useState(false);

  const items = [
    {
      id: 'retry',
      label: 'Retry',
      icon: RotateCcw,
      onAction: () =>
        retry.mutate(
          { id: work.id },
          {
            onSuccess: () => toast.success(`Trying “${work.name}” again now.`),
            onError: (error) => toast.error(errorMessage(error)),
          },
        ),
    },
    { id: 'delete', label: 'Delete', icon: Trash2, onAction: () => setAsking(true) },
  ];

  const deleteIt = async () => {
    try {
      await remove.mutateAsync({ id: work.id });
    } catch (error) {
      toast.error(errorMessage(error));
      throw error; // keeps the check open
    }
    toast.success(`Deleted “${work.name}”.`);
  };

  return (
    <>
      <RowActions label={`Actions for ${work.name}`} items={items} />
      <ConfirmDialog
        title={`Delete “${work.name}”?`}
        message="It won’t be tried again. This can’t be undone."
        confirmLabel="Delete"
        tone="danger"
        isOpen={asking}
        onOpenChange={setAsking}
        onConfirm={deleteIt}
      />
    </>
  );
}
