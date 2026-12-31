import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { useDeleteNewsletter } from '../api/useNewsletters';

/**
 * Asks, then deletes a newsletter's draft. `onDeleted` runs after (the
 * editor leaves the page).
 * @param {{ newsletter: { id: string, subject: string }, isOpen: boolean, onOpenChange: (open: boolean) => void, onDeleted?: () => void }} props
 */
export function DeleteDraftDialog({ newsletter, isOpen, onOpenChange, onDeleted }) {
  const toast = useToast();
  const remove = useDeleteNewsletter();

  const confirm = () =>
    remove.mutateAsync(newsletter.id).then(
      () => {
        toast.success('Draft deleted');
        onDeleted?.();
      },
      (error) => {
        toast.error(errorMessage(error));
        throw error;
      },
    );

  return (
    <ConfirmDialog
      title={`Delete “${newsletter.subject}”?`}
      message="The draft is gone for good. Nobody was sent it."
      confirmLabel="Delete draft"
      tone="danger"
      onConfirm={confirm}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    />
  );
}
