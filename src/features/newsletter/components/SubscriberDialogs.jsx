import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { useDeleteSubscribers, useUnsubscribeSubscribers } from '../api/useSubscribers';
import { peopleCount } from '../utils/labels';

/**
 * Asks, then unsubscribes people from the newsletter, or deletes them from
 * its list for good (ADR 0067).
 * @param {{ act: 'unsubscribe' | 'delete' | null, ids: string[], onClose: () => void, onDone: () => void }} props
 *   `act`: which is being asked, null for neither
 */
export function SubscriberDialogs({ act, ids, onClose, onDone }) {
  const toast = useToast();
  const unsubscribe = useUnsubscribeSubscribers();
  const remove = useDeleteSubscribers();
  const what = peopleCount(ids.length);

  /** The dialog stays open when it fails, with why in a toast. */
  const run = async (change, said) => {
    let result;
    try {
      result = await change.mutateAsync({ ids });
    } catch (error) {
      toast.error(errorMessage(error));
      throw error;
    }
    toast.success(said(result));
    onDone();
  };

  return (
    <>
      <ConfirmDialog
        title={`Unsubscribe ${what}?`}
        message="They won’t get the newsletter any more. Only they can join again, on the website. The church’s other emails carry on."
        confirmLabel="Unsubscribe"
        onConfirm={() => run(unsubscribe, ({ updated }) => `${peopleCount(updated)} unsubscribed.`)}
        isOpen={act === 'unsubscribe'}
        onOpenChange={(open) => !open && onClose()}
      />
      <ConfirmDialog
        title={`Delete ${what}?`}
        message="They’re gone from the newsletter’s list for good, with whether they unsubscribed, so a newsletter to a group they’re in would reach them again. To only stop their newsletters, unsubscribe them instead."
        confirmLabel={`Delete ${what}`}
        tone="danger"
        onConfirm={() => run(remove, ({ deleted }) => `${peopleCount(deleted)} deleted.`)}
        isOpen={act === 'delete'}
        onOpenChange={(open) => !open && onClose()}
      />
    </>
  );
}
