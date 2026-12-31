import { useState } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { ResultDialog } from '@/components/ui/ResultDialog/ResultDialog';
import { Select } from '@/components/ui/Select/Select';
import { FormSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { useToast } from '@/components/ui/Toast/Toast';
import { couldNotLoad } from '@/lib/api/queries';
import { plural } from '@/lib/format/format';
import { useAddToUnit } from '../api/useUnitMembers';
import { useUnits } from '../api/useUnits';

/** Why someone couldn't join (the API's why). */
const WHY = Object.freeze({
  no_account: 'They don’t sign in yet. Invite them to sign in, then add them.',
  not_active: 'Their sign-in isn’t active yet, or was deactivated.',
  not_member: 'They aren’t a member yet.',
});

const members = (count) => plural(count, 'member', 'members');
const who = (people) => (people.length === 1 ? people[0].name : members(people.length));

/** The unit to join: for one person, not those they're already in. */
function UnitForm({ people, onAdded, onClose }) {
  const units = useUnits();
  const add = useAddToUnit();
  const [unitId, setUnitId] = useState(null);
  const [error, setError] = useState('');

  if (units.isPending) return <FormSkeleton fields={1} />;
  if (couldNotLoad(units)) return <ErrorState error={units.error} onRetry={() => units.refetch()} />;

  const theirs = new Set(people.length === 1 ? people[0].units?.map((unit) => unit.id) : []);
  const choices = units.data.filter((unit) => !theirs.has(unit.id));
  const unit = choices.find((choice) => choice.id === unitId);

  const submit = (event) => {
    event.preventDefault();
    if (!unit) return setError('Choose a unit.');
    setError('');
    add.mutate({ unitId: unit.id, personIds: people.map((person) => person.id) }, { onSuccess: (answer) => onAdded(answer, unit) });
  };

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5">
      <FormError error={add.error} />
      <Select
        label="Unit"
        placeholder="Choose a unit"
        options={choices.map(({ id, name }) => ({ value: id, label: name }))}
        value={unitId}
        onChange={setUnitId}
        error={error}
      />
      <p className="text-ui text-ink-muted">
        {people.length === 1 ? 'They join as an ordinary member.' : 'They join as ordinary members.'} Choose who leads on the unit’s page.
      </p>
      {unit?.kind === 'follow_up' && (
        <p className="text-ui text-ink">
          The Follow-up unit sees everyone who visits, so joining it signs {people.length === 1 ? 'them' : 'each of them'} out once. They sign in again as usual.
        </p>
      )}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={add.isPending}>
          Cancel
        </Button>
        <Button type="submit" loading={add.isPending}>
          Add to the unit
        </Button>
      </div>
    </form>
  );
}

/**
 * Adds members to a unit they choose (ADR 0061; admins), from Members for
 * those ticked or one row, or from a member's page. When not everyone
 * joined, it says who did, who was already in it, and who couldn't and why; `onAdded` comes once that's closed.
 * @param {{ people: { id: string, name: string, units?: { id: string }[] }[], isOpen: boolean, onClose: () => void, onAdded?: () => void }} props
 */
export function AddToUnitDialog({ people, isOpen, onClose, onAdded }) {
  const toast = useToast();
  const [result, setResult] = useState(null);

  const finish = ({ added, already_in: alreadyIn, skipped }, unit) => {
    if (alreadyIn.length + skipped.length > 0) {
      setResult({
        title: added.length === 0 ? `No one joined ${unit.name}` : `${who(added)} joined ${unit.name}`,
        groups: [
          { title: 'Couldn’t join', items: skipped.map((person) => ({ ...person, note: WHY[person.why] ?? person.why })) },
          { title: 'Already in it', items: alreadyIn },
          { title: 'Joined', items: added },
        ],
      });
    } else {
      toast.success(`${who(added)} joined ${unit.name}.`);
      onAdded?.();
    }
    onClose();
  };

  const closeResult = () => {
    setResult(null);
    onAdded?.();
  };

  return (
    <>
      <Modal title={`Add ${who(people)} to a unit`} isOpen={isOpen} onOpenChange={(open) => !open && onClose()}>
        <UnitForm people={people} onAdded={finish} onClose={onClose} />
      </Modal>
      <ResultDialog title={result?.title ?? ''} groups={result?.groups ?? []} isOpen={result !== null} onClose={closeResult} />
    </>
  );
}
