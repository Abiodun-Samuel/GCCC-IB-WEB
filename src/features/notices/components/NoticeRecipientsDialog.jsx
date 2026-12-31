import { useId, useState } from 'react';
import { Alert } from '@/components/ui/Alert/Alert';
import { Button } from '@/components/ui/Button/Button';
import { Checkbox } from '@/components/ui/Checkbox/Checkbox';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Modal } from '@/components/ui/Modal/Modal';
import { RecipientChips } from '@/components/ui/RecipientChips/RecipientChips';
import { SearchInput } from '@/components/ui/SearchInput/SearchInput';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { useToast } from '@/components/ui/Toast/Toast';
import { useUnits } from '@/features/units';
import { couldNotLoad } from '@/lib/api/queries';
import { useGloryTeamSearch, useSetNoticeRecipients } from '../api/useNotices';
import { MOST_RECIPIENTS, saveError } from '../utils/notices';

const GROUP_TITLE = 'text-ui font-semibold text-ink';

/** The church's units, each a tick box for its leaders. */
function UnitChoices({ chosen, onToggle }) {
  const units = useUnits();

  if (units.isPending) {
    return (
      <div aria-hidden="true" className="grid gap-2 sm:grid-cols-2">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-6 w-28" />
      </div>
    );
  }
  if (couldNotLoad(units)) return <ErrorState error={units.error} onRetry={() => units.refetch()} />;

  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {units.data.map((unit) => (
        <Checkbox key={unit.id} isSelected={chosen.includes(unit.id)} onChange={() => onToggle(unit.id)}>
          {unit.name}
        </Checkbox>
      ))}
    </div>
  );
}

/** People found in the Glory Team by name or email, each with an Add button; those already chosen are left out. */
function PeopleFound({ search, chosenIds, onAdd }) {
  const found = useGloryTeamSearch(search);

  if (search === '') return null;
  if (found.isPending) return <Skeleton className="h-8 w-full" />;
  if (couldNotLoad(found)) return <ErrorState error={found.error} onRetry={() => found.refetch()} />;

  const people = found.data.filter((person) => !chosenIds.includes(person.id));
  if (people.length === 0) {
    return (
      <p className="text-ui text-ink-muted">No one found. Only active members of the Glory Team show here.</p>
    );
  }

  return (
    <ul aria-label="People found" className="flex flex-col divide-y divide-line">
      {people.map((person) => (
        <li key={person.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2">
          <span className="min-w-0 break-words text-ui text-ink">
            {person.name} <span className="text-ink-muted">({person.email})</span>
          </span>
          <Button
            variant="secondary"
            size="xs"
            onClick={() => onAdd(person)}
            aria-label={`Add ${person.name}`}
          >
            Add
          </Button>
        </li>
      ))}
    </ul>
  );
}

/**
 * Chooses who gets a notice (round C2, spec 18.4): all admins, any units'
 * leaders and assistant leaders, and people found in the Glory Team. Mount
 * it only while it's open.
 * @param {{ notice: { notice: string, label: string, recipients: object[] }, onClose: () => void }} props
 */
export function NoticeRecipientsDialog({ notice, onClose }) {
  const toast = useToast();
  const save = useSetNoticeRecipients();
  const [admins, setAdmins] = useState(() =>
    notice.recipients.some((recipient) => recipient.kind === 'admins'),
  );
  const [unitIds, setUnitIds] = useState(() =>
    notice.recipients
      .filter((recipient) => recipient.kind === 'unit_leaders')
      .map((recipient) => recipient.unit_id),
  );
  const [people, setPeople] = useState(() =>
    notice.recipients
      .filter((recipient) => recipient.kind === 'person')
      .map((recipient) => ({ id: recipient.user_id, name: recipient.name })),
  );
  const [search, setSearch] = useState('');
  const [problem, setProblem] = useState('');
  const formId = useId();

  const toggleUnit = (id) =>
    setUnitIds((ids) => (ids.includes(id) ? ids.filter((chosen) => chosen !== id) : [...ids, id]));

  const recipients = [
    ...(admins ? [{ kind: 'admins' }] : []),
    ...unitIds.map((unit_id) => ({ kind: 'unit_leaders', unit_id })),
    ...people.map((person) => ({ kind: 'person', user_id: person.id })),
  ];

  const submit = (event) => {
    event.preventDefault();
    if (recipients.length === 0) return setProblem('Choose who gets this notice.');
    if (recipients.length > MOST_RECIPIENTS) return setProblem(`Choose ${MOST_RECIPIENTS} or fewer.`);
    setProblem('');
    save.mutate(
      { notice: notice.notice, recipients },
      {
        onSuccess: () => {
          toast.success(`Saved who gets ${notice.label}`);
          onClose();
        },
      },
    );
  };

  return (
    <Modal title={`Who gets ${notice.label}`} isOpen onOpenChange={(open) => !open && onClose()}>
      {/* The search is a form of its own, so the choices' form ends before it and Save names it. */}
      <div className="flex flex-col gap-6">
        <p className="text-ui text-ink-muted">
          Choose one or more. A notice nobody active would get goes to the admins.
        </p>
        {(problem || save.error) && (
          <Alert variant="error">
            <p>{problem || saveError(save.error)}</p>
          </Alert>
        )}
        <form id={formId} noValidate onSubmit={submit} className="flex flex-col gap-6">
          <Checkbox isSelected={admins} onChange={setAdmins}>
            All admins
          </Checkbox>
          <fieldset className="flex flex-col gap-3">
            <legend className={GROUP_TITLE}>Units’ leaders</legend>
            <p className="text-caption text-ink-muted">Each unit’s leaders and assistant leaders.</p>
            <UnitChoices chosen={unitIds} onToggle={toggleUnit} />
          </fieldset>
        </form>
        <fieldset className="flex flex-col gap-3">
          <legend className={GROUP_TITLE}>People</legend>
          {people.length > 0 && (
            <RecipientChips
              label="Chosen people"
              recipients={people}
              onRemove={(id) => setPeople((chosen) => chosen.filter((person) => person.id !== id))}
            />
          )}
          <div role="search" aria-label="Find someone">
            <SearchInput
              label="Find someone in the Glory Team"
              placeholder="Name or email"
              onSearch={setSearch}
            />
          </div>
          <PeopleFound
            search={search}
            chosenIds={people.map((person) => person.id)}
            onAdd={(person) => setPeople((chosen) => [...chosen, { id: person.id, name: person.name }])}
          />
        </fieldset>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={save.isPending}>
            Save
          </Button>
        </div>
      </div>
    </Modal>
  );
}
