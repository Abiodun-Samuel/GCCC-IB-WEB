import { MailWarning } from 'lucide-react';
import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { formatDateIn } from '@/lib/format/format';
import { useRetryEmail } from '../api/usePeople';

/**
 * Under a person's email, once ZeptoMail said it bounced for good (phase Q,
 * ADR 0052): messages stopped going to it. Whoever may change their
 * details can try it again, after checking it; changing the address works
 * at once without this.
 * @param {{ person: { id: string, email_bounced_at: string, can: { edit: boolean } }, timeZone: string }} props
 */
export function BouncedAddress({ person, timeZone }) {
  const retry = useRetryEmail(person.id);
  const toast = useToast();

  const tryAgain = () =>
    retry.mutate(undefined, {
      onSuccess: () => toast.success('Messages will go to this address again.'),
      onError: (error) => toast.error(`Couldn’t try this address again. ${errorMessage(error)}`),
    });

  return (
    <span className="mt-1.5 flex flex-col items-start gap-1.5">
      <Badge tone="danger" size="xs" icon={MailWarning}>
        Address bounced
      </Badge>
      <span className="text-caption text-ink-muted">
        Emails to this address bounced on {formatDateIn(person.email_bounced_at, timeZone)}, so messages stopped going to it.
      </span>
      {person.can.edit && (
        <Button variant="secondary" size="sm" loading={retry.isPending} onClick={tryAgain}>
          Try this address again
        </Button>
      )}
    </span>
  );
}
