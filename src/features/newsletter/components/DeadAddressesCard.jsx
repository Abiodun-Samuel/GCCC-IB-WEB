import { useState } from 'react';
import { useSession } from '@/app/session';
import { Alert } from '@/components/ui/Alert/Alert';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { useToast } from '@/components/ui/Toast/Toast';
import { SetUpState, SetUpStateSkeleton } from '@/features/email-settings';
import { errorMessage } from '@/lib/api/errorMessage';
import { formatDateTime } from '@/lib/format/format';
import { useRemoveNewsletterReportsKey } from '../api/useNewsletterMailbox';
import { InboxKeyDialog } from './InboxKeyDialog';

/** Entering, changing or taking away the key (super admins). */
function KeyActions({ address, isSetUp }) {
  const toast = useToast();
  const remove = useRemoveNewsletterReportsKey();
  const [open, setOpen] = useState(null);
  const close = () => setOpen(null);

  const stop = async () => {
    try {
      await remove.mutateAsync();
    } catch (error) {
      toast.error(errorMessage(error));
      throw error; // keeps the check open
    }
    toast.success('The key is deleted, and the mailbox isn’t read any more.');
  };

  return (
    <div className="flex flex-wrap gap-3">
      <Button onClick={() => setOpen('key')}>{isSetUp ? 'Change the key' : 'Enter the key'}</Button>
      {isSetUp && (
        <Button variant="secondary" onClick={() => setOpen('stop')}>
          Stop checking
        </Button>
      )}
      {open === 'key' && <InboxKeyDialog address={address} onClose={close} />}
      <ConfirmDialog
        title="Stop checking for addresses that don’t work?"
        message="The key is deleted here, and newsletters go on going to addresses that stop working. Delete the key in Hostinger too. Addresses found already stay left out."
        confirmLabel="Stop checking"
        onConfirm={stop}
        isOpen={open === 'stop'}
        onOpenChange={(isOpen) => !isOpen && close()}
      />
    </div>
  );
}

/**
 * Whether the newsletter's own mailbox is read for newsletters that came back
 * (ADR 0069), when it last was and what stopped it; a super admin enters the
 * key that lets it.
 * @param {{ address: string | null, reports: { set_up: boolean, read_at: string | null, problem: string | null }, canChange: boolean }} props
 */
export function DeadAddressesCard({ address, reports, canChange }) {
  const { me } = useSession();
  const { set_up: isSetUp, read_at: readAt, problem } = reports;

  return (
    <Card className="flex flex-col gap-5">
      <SetUpState isSetUp={isSetUp}>
        {isSetUp && (readAt ? `Last read ${formatDateTime(readAt, me.church.timezone)}.` : 'It hasn’t been read yet.')}
      </SetUpState>
      {problem && <Alert variant="warning">{problem}</Alert>}
      {!canChange && <p className="text-ui text-ink-muted">Only a super admin can change this.</p>}
      {canChange && (address === null ? <p className="text-ui text-ink-muted">Add the newsletter’s mailbox first.</p> : <KeyActions address={address} isSetUp={isSetUp} />)}
    </Card>
  );
}

/** The card while the page loads: its state's line. */
export function DeadAddressesCardSkeleton() {
  return (
    <Card aria-hidden="true">
      <SetUpStateSkeleton />
    </Card>
  );
}
