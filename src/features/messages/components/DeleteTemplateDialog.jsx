import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { useDeleteMessageTemplate } from '../api/useMessages';

/**
 * Asks, then deletes a template. `onDeleted` runs after (the editor leaves
 * the page).
 * @param {{ template: { id: string, name: string }, isOpen: boolean, onOpenChange: (open: boolean) => void, onDeleted?: () => void }} props
 */
export function DeleteTemplateDialog({ template, isOpen, onOpenChange, onDeleted }) {
  const toast = useToast();
  const deleteTemplate = useDeleteMessageTemplate();

  const confirm = () =>
    deleteTemplate.mutateAsync(template.id).then(
      () => {
        toast.success('Template deleted');
        onDeleted?.();
      },
      (error) => {
        toast.error(errorMessage(error));
        throw error;
      },
    );

  return (
    <ConfirmDialog
      title={`Delete “${template.name}”?`}
      message="Messages already written from it stay as they are."
      confirmLabel="Delete template"
      tone="danger"
      onConfirm={confirm}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    />
  );
}
