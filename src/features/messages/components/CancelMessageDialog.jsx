import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { useCancelMessage } from '../api/useMessages';

/**
 * Asks, then cancels a scheduled message. One that has started sending
 * can't be (409); the toast says so.
 * @param {{ messageId: string, isOpen: boolean, onOpenChange: (open: boolean) => void }} props
 */
export function CancelMessageDialog({ messageId, isOpen, onOpenChange }) {
  const toast = useToast();
  const cancelMessage = useCancelMessage();

  const confirm = () =>
    cancelMessage.mutateAsync(messageId).then(
      () => toast.success('Message cancelled'),
      (error) => {
        toast.error(errorMessage(error));
        throw error;
      },
    );

  return (
    <ConfirmDialog
      title="Cancel this message?"
      message="It won’t be sent to anyone. To send it later, write it again."
      confirmLabel="Cancel message"
      cancelLabel="Keep it"
      tone="danger"
      onConfirm={confirm}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    />
  );
}
