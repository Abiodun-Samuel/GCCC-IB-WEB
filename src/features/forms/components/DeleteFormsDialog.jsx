import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { useDeleteForms } from '../api/useFormResponses';
import { formsCount } from '../utils/labels';

/**
 * Asks before deleting forms for good, then deletes them.
 * @param {{ ids: string[], isOpen: boolean, onOpenChange: (open: boolean) => void, onDeleted?: () => void }} props
 */
export function DeleteFormsDialog({ ids, isOpen, onOpenChange, onDeleted }) {
  const remove = useDeleteForms();
  const toast = useToast();
  const what = formsCount(ids.length);

  return (
    <ConfirmDialog
      title={`Delete ${what}?`}
      message="They’re gone for good: nobody can read them again. The audit trail keeps only how many."
      confirmLabel={`Delete ${what}`}
      tone="danger"
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      onConfirm={async () => {
        let deleted;
        try {
          ({ deleted } = await remove.mutateAsync({ ids }));
        } catch (error) {
          toast.error(errorMessage(error));
          throw error; // keeps the dialog open
        }
        toast.success(`${formsCount(deleted)} deleted.`);
        onDeleted?.();
      }}
    />
  );
}
