import { useState } from 'react';
import { POSITION_LABELS } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { FIELD_ERROR_CLASSES, FieldErrorText } from '@/components/ui/FormField/FieldErrorText';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { RadioGroup } from '@/components/ui/RadioGroup/RadioGroup';
import { SearchInput } from '@/components/ui/SearchInput/SearchInput';
import { Select } from '@/components/ui/Select/Select';
import { FormSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { useToast } from '@/components/ui/Toast/Toast';
import { couldNotLoad } from '@/lib/api/queries';
import { useSetUnitMember, useUnitCandidates } from '../api/useUnitMembers';

/** The places the admin can give, plainest first. */
const PLACES = ['member', 'assistant', 'leader'].map((value) => ({ value, label: POSITION_LABELS[value] }));

/** Who can be added: found by name or email, one picked. */
function Candidates({ unitId, search, picked, onPick, error }) {
  const candidates = useUnitCandidates(unitId, search);

  if (candidates.isPending) return <FormSkeleton fields={1} button={false} />;
  if (couldNotLoad(candidates)) return <ErrorState error={candidates.error} onRetry={() => candidates.refetch()} />;
  if (candidates.data.data.length === 0) {
    return (
      <div className="flex flex-col gap-1.5">
        <p className="text-ui text-ink-muted">No one found. Only active members of the church who aren’t in this unit show here.</p>
        {error && (
          <p role="alert" className={FIELD_ERROR_CLASSES}>
            <FieldErrorText>{error}</FieldErrorText>
          </p>
        )}
      </div>
    );
  }

  return (
    <RadioGroup
      label="Who to add"
      orientation="vertical"
      options={candidates.data.data.map((person) => ({ value: person.id, label: `${person.name} (${person.email})` }))}
      value={picked?.id ?? null}
      onChange={(id) => onPick(candidates.data.data.find((person) => person.id === id))}
      error={error}
    />
  );
}

/**
 * Adds someone to a unit (2E, ADR 0022): find them among the church's active
 * accounts not yet in it, pick one, and, for the admin, their place. A unit's
 * leaders add plain members. Mount it only while it's open.
 * @param {{ unit: { id: string, name: string, can: { appoint: boolean } }, onClose: () => void }} props
 */
export function AddUnitMemberDialog({ unit, onClose }) {
  const toast = useToast();
  const add = useSetUnitMember(unit.id);
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState(null);
  const [position, setPosition] = useState('member');
  const [pickError, setPickError] = useState('');

  const submit = (event) => {
    event.preventDefault();
    if (!picked) return setPickError('Choose who to add.');
    setPickError('');
    add.mutate(
      { userId: picked.id, position },
      {
        onSuccess: () => {
          toast.success(`${picked.name} added to ${unit.name}`);
          onClose();
        },
      },
    );
  };

  return (
    <Modal title={`Add a member to ${unit.name}`} isOpen onOpenChange={(open) => !open && onClose()}>
      <div className="flex flex-col gap-5">
        <div role="search" aria-label="Find someone to add">
          <SearchInput label="Find someone" placeholder="Name or email" onSearch={setSearch} />
        </div>
        <form noValidate onSubmit={submit} className="flex flex-col gap-5">
          <FormError error={add.error} />
          <Candidates unitId={unit.id} search={search} picked={picked} onPick={setPicked} error={pickError} />
          {unit.can.appoint && <Select label="Place" options={PLACES} value={position} onChange={setPosition} />}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={onClose} disabled={add.isPending}>
              Cancel
            </Button>
            <Button type="submit" loading={add.isPending}>
              Add
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
