import { useState } from 'react';
import { Alert } from '@/components/ui/Alert/Alert';
import { Button } from '@/components/ui/Button/Button';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { RadioGroup } from '@/components/ui/RadioGroup/RadioGroup';
import { SearchInput } from '@/components/ui/SearchInput/SearchInput';
import { FormSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { useToast } from '@/components/ui/Toast/Toast';
import { couldNotLoad } from '@/lib/api/queries';
import { useAdminCandidates, useChangeRole } from '../api/useAccounts';

/** The members found, one picked. */
function Candidates({ search, picked, onPick, error }) {
  const candidates = useAdminCandidates(search);

  if (candidates.isPending) return <FormSkeleton fields={1} button={false} />;
  if (couldNotLoad(candidates)) return <ErrorState error={candidates.error} onRetry={() => candidates.refetch()} />;
  const found = candidates.data.data;
  if (found.length === 0) {
    return (
      <p className="text-ui text-ink-muted">
        No one found. Only members who already sign in show here: invite others from Members first.
      </p>
    );
  }

  return (
    <RadioGroup
      label="Who to make an admin"
      orientation="vertical"
      options={found.map((account) => ({ value: account.id, label: `${account.name} (${account.email})` }))}
      value={picked?.id ?? null}
      onChange={(id) => onPick(found.find((account) => account.id === id))}
      error={error}
    />
  );
}

/**
 * Makes a member an admin of the church (ADR 0059; super admins): find them,
 * pick them, and read what it gives them before pressing. Mount it only
 * while it's open.
 * @param {{ onClose: () => void }} props
 */
export function AddAdminDialog({ onClose }) {
  const toast = useToast();
  const change = useChangeRole();
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState(null);
  const [pickError, setPickError] = useState('');

  // A new search may not hold the one picked, so the choice starts again with it.
  const searchFor = (words) => {
    setSearch(words);
    setPicked(null);
  };

  const submit = (event) => {
    event.preventDefault();
    if (!picked) return setPickError('Choose who to make an admin.');
    setPickError('');
    change.mutate(
      { id: picked.id, role: 'admin' },
      {
        onSuccess: () => {
          toast.success(`${picked.name} is an admin now.`);
          onClose();
        },
      },
    );
  };

  return (
    <Modal title="Add a church admin" isOpen onOpenChange={(open) => !open && onClose()}>
      <div className="flex flex-col gap-5">
        <div role="search" aria-label="Find a member">
          <SearchInput label="Find a member" placeholder="Name or email" onSearch={searchFor} />
        </div>
        <form noValidate onSubmit={submit} className="flex flex-col gap-5">
          <FormError error={change.error} />
          <Candidates search={search} picked={picked} onPick={setPicked} error={pickError} />
          <Alert variant="warning" title="What an admin can do">
            See and change everyone’s details, email the whole church, and change the church’s settings. They’re signed out
            now, and have it when they sign in again.
          </Alert>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={onClose} disabled={change.isPending}>
              Cancel
            </Button>
            <Button type="submit" loading={change.isPending}>
              Make them an admin
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
