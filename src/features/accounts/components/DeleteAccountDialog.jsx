import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { useDeleteAccount } from '../api/useAccounts';

/**
 * Asks before deleting a deactivated account for good (2F item 4): their
 * name must be typed. A refusal keeps the dialog open with the API's reason.
 * @param {{
 *   account: { id: string, name: string },
 *   isOpen: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   onDeleted?: () => void,
 * }} props `onDeleted` runs after the toast, e.g. to leave the account's page.
 */
export function DeleteAccountDialog({ account, isOpen, onOpenChange, onDeleted }) {
  const toast = useToast();
  const deleteAccount = useDeleteAccount(account.id);

  return (
    <ConfirmDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={`Delete ${account.name} permanently?`}
      message={
        <>
          <p>Their name, email, phone, address and photo are erased, and they leave every unit. This can’t be undone.</p>
          <p className="mt-2">What they did stays on people’s timelines and messages as “Deleted member”.</p>
        </>
      }
      confirmationText={account.name}
      confirmLabel="Delete permanently"
      tone="danger"
      onConfirm={async () => {
        try {
          await deleteAccount.mutateAsync();
        } catch (error) {
          toast.error(errorMessage(error));
          throw error; // keeps the dialog open
        }
        toast.success(`${account.name} deleted.`);
        onDeleted?.();
      }}
    />
  );
}
