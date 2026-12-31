import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { formatCount } from '@/lib/format/format';
import { useCancelNewsletter } from '../api/useNewsletters';

/** What it asks, and says once it's done: a scheduled one becomes a draft again; one going out stops. */
const words = ({ status, subject, counts }) =>
  status === 'scheduled'
    ? {
        title: `Take “${subject}” back to a draft?`,
        message: 'It won’t go at its time. You can change it, then send or schedule it again.',
        confirmLabel: 'Back to a draft',
        done: 'It’s a draft again',
      }
    : {
        title: `Stop sending “${subject}”?`,
        message: `${formatCount(counts.sent)} ${counts.sent === 1 ? 'has' : 'have'} it already, which can’t be undone. The other ${formatCount(counts.waiting)} won’t get it.`,
        confirmLabel: 'Stop sending',
        done: 'Stopped. Whoever hadn’t got it yet won’t.',
        tone: 'danger',
      };

/**
 * Asks, then takes a scheduled newsletter back to a draft, or stops one
 * going out (ADR 0067).
 * @param {{ newsletter: object, isOpen: boolean, onOpenChange: (open: boolean) => void }} props
 */
export function CancelNewsletterDialog({ newsletter, isOpen, onOpenChange }) {
  const toast = useToast();
  const cancel = useCancelNewsletter();
  const { done, ...asked } = words(newsletter);

  const confirm = () =>
    cancel.mutateAsync(newsletter.id).then(
      () => toast.success(done),
      (error) => {
        toast.error(errorMessage(error));
        throw error;
      },
    );

  return <ConfirmDialog {...asked} cancelLabel="Leave it" onConfirm={confirm} isOpen={isOpen} onOpenChange={onOpenChange} />;
}
