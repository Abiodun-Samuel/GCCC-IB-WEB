import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '@/components/ui/Button/Button';
import { FormError } from '@/components/ui/FormError/FormError';
import { HandoverFields } from '@/components/ui/HandoverFields/HandoverFields';
import { Modal } from '@/components/ui/Modal/Modal';
import { useToast } from '@/components/ui/Toast/Toast';
import { plural } from '@/lib/format/format';
import { applyHandoverError, HANDOVER_DEFAULTS, handoverBody, handoverSchema, handoverTakers } from '@/lib/forms/handover';
import { useActiveAccounts, useAccountActivation } from '../api/useAccounts';

/** What deactivating means, shared with the plain confirm for accounts with no people. */
export const DEACTIVATE_MESSAGE = 'They’ll be signed out everywhere and can’t sign in until they’re reactivated again.';

/**
 * Deactivating an account that has open people (people core spec 7.8): the
 * dialog also asks who takes them over, one person in the Follow-up unit or
 * shared across everyone who gets new first timers. Only the count is shown,
 * never the people. Mount it only while it's open.
 * @param {{ account: { id: string, name: string, open_people_count: number }, onClose: () => void }} props
 */
export function DeactivateDialog({ account, onClose }) {
  const toast = useToast();
  const activation = useAccountActivation(account.id);
  const accounts = useActiveAccounts();
  const [formError, setFormError] = useState(null);
  const count = account.open_people_count;
  const { control, handleSubmit, setError } = useForm({ resolver: zodResolver(handoverSchema), defaultValues: HANDOVER_DEFAULTS });
  const handover = useWatch({ control, name: 'handover' });

  const onSubmit = (values) => {
    setFormError(null);
    activation.mutate(
      { active: false, body: handoverBody(values) },
      {
        onSuccess: () => {
          toast.success(`${account.name} deactivated. Their ${plural(count, 'person was', 'people were')} handed over.`);
          onClose();
        },
        onError: (error) => {
          if (!applyHandoverError(error, setError)) setFormError(error);
        },
      },
    );
  };

  return (
    <Modal title={`Deactivate ${account.name}?`} isOpen onOpenChange={(open) => !open && onClose()} role="alertdialog">
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1 text-ui text-ink-muted">
          <p>{DEACTIVATE_MESSAGE}</p>
          <p>
            {account.name} has {plural(count, 'open person', 'open people')}. Choose who takes them over.
          </p>
        </div>
        <FormError error={formError} />
        <HandoverFields
          control={control}
          handover={handover}
          takers={handoverTakers(accounts.data ?? [], account.id)}
          takersLoading={accounts.isPending}
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={activation.isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" loading={activation.isPending}>
            Deactivate
          </Button>
        </div>
      </form>
    </Modal>
  );
}
