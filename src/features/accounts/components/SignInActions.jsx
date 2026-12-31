import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/Button/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { useToast } from '@/components/ui/Toast/Toast';
import { MEMBERS_PATH } from '@/features/people';
import { errorMessage } from '@/lib/api/errorMessage';
import { useAccountActivation, useResendInvitation } from '../api/useAccounts';
import { DEACTIVATE_MESSAGE, DeactivateDialog } from './DeactivateDialog';
import { DeleteAccountDialog } from './DeleteAccountDialog';

/** Each button's width while the page loads, by the account's status: what SignInActions shows. */
export const ACTION_WIDTHS = Object.freeze({
  invited: ['w-40', 'w-28'],
  deactivated: ['w-28', 'w-44'],
  active: ['w-28'],
  pending: ['w-28'],
});

/**
 * The admin's buttons in a member's sign-in banner (design A): resend the
 * invitation, deactivate or reactivate, delete a deactivated account for
 * good. Deactivate and Delete stay danger red on the banner; a refusal is a toast.
 * @param {{ account: object }} props
 */
export function SignInActions({ account }) {
  const toast = useToast();
  const activation = useAccountActivation(account.id);
  const resend = useResendInvitation(account.id);
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const run = (mutation, value, onSuccess) =>
    mutation.mutateAsync(value).then(onSuccess, (error) => toast.error(errorMessage(error)));

  return (
    <>
      {account.status === 'invited' && (
        <Button
          variant="feature-outline"
          loading={resend.isPending}
          onClick={() =>
            run(resend, undefined, () => toast.success(`Invitation sent again to ${account.email}`))
          }
        >
          Resend invitation
        </Button>
      )}
      {account.status === 'deactivated' ? (
        <>
          <Button
            variant="feature-outline"
            loading={activation.isPending}
            onClick={() => run(activation, { active: true })}
          >
            Reactivate
          </Button>
          <Button variant="danger" onClick={() => setDeleting(true)}>
            Delete permanently
          </Button>
        </>
      ) : (
        <Button variant="danger" onClick={() => setConfirming(true)}>
          Deactivate
        </Button>
      )}
      {(account.open_people_count ?? 0) > 0 ? (
        // They have people: the dialog also asks who takes them over.
        confirming && <DeactivateDialog account={account} onClose={() => setConfirming(false)} />
      ) : (
        <ConfirmDialog
          isOpen={confirming}
          onOpenChange={setConfirming}
          title={`Deactivate ${account.name}?`}
          message={DEACTIVATE_MESSAGE}
          confirmLabel="Deactivate"
          tone="danger"
          onConfirm={() => run(activation, { active: false })}
        />
      )}
      {account.status === 'deactivated' && (
        <DeleteAccountDialog
          account={account}
          isOpen={deleting}
          onOpenChange={setDeleting}
          onDeleted={() => navigate(MEMBERS_PATH)}
        />
      )}
    </>
  );
}
