import { useEffect, useRef, useState } from 'react';
import { POSITION_LABELS } from '@/app/session';
import { Alert } from '@/components/ui/Alert/Alert';
import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Modal } from '@/components/ui/Modal/Modal';
import { RadioGroup } from '@/components/ui/RadioGroup/RadioGroup';
import { SearchInput } from '@/components/ui/SearchInput/SearchInput';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { useToast } from '@/components/ui/Toast/Toast';
import { couldNotLoad } from '@/lib/api/queries';
import { errorMessage } from '@/lib/api/errorMessage';
import { useLeaderSearch, useSetUnitMember } from '../api/useUnitMembers';

/** A leader's places; "Not a leader" keeps them in the unit as a member. */
const PLACES = [
  { value: 'leader', label: POSITION_LABELS.leader },
  { value: 'assistant', label: POSITION_LABELS.assistant },
  { value: 'member', label: 'Not a leader' },
];
const LIST = 'divide-y divide-line rounded-control border border-line';
const RESULT_SKELETON_ROWS = 3;
const names = new Intl.ListFormat('en-GB', { type: 'conjunction' });

/** "Leaders saved.", saying who the change signed out. */
function savedWords(signedOut) {
  if (signedOut.length === 0) return 'Leaders saved.';
  const who = `${names.format(signedOut)} ${signedOut.length === 1 ? 'was' : 'were'}`;
  return `Leaders saved. ${who} signed out: in the Follow-up unit they sign in with a code sent to their email.`;
}

/** A change to send: a place that differs from the one saved, never a newcomer left as "Not a leader". */
const changed = (row) => row.position !== row.saved && !(row.saved === null && row.position === 'member');

/** People found by the search, each with Add; those already listed are left out. */
function LeaderSearchResults({ unitId, search, listed, onPick }) {
  const found = useLeaderSearch(unitId, search);

  if (search === '') return <p className="text-ui text-ink-muted">Type a name or email to find someone.</p>;
  if (found.isPending) {
    return (
      <ul className={LIST} aria-hidden="true">
        {Array.from({ length: RESULT_SKELETON_ROWS }, (_, index) => (
          <li key={index} className="flex items-center justify-between gap-3 px-3 py-2.5">
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3.5 w-48 max-w-full" />
            </div>
            <Skeleton control="sm" className="w-16" />
          </li>
        ))}
      </ul>
    );
  }
  if (couldNotLoad(found)) return <ErrorState error={found.error} onRetry={() => found.refetch()} />;

  const people = found.data.filter((person) => !listed.has(person.id));
  if (people.length === 0) {
    return (
      <p className="text-ui text-ink-muted">
        {found.data.length === 0 ? 'No one found. Only active members of the church show here.' : 'Everyone found is listed above.'}
      </p>
    );
  }

  return (
    <ul className={LIST} aria-label="People found">
      {people.map((person) => (
        <li key={person.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 py-2.5">
          <div className="flex min-w-48 flex-1 flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-ui font-medium text-ink wrap-break-word">{person.name}</span>
              <Badge tone={person.in_unit ? 'neutral' : 'brand'} size="xs">
                {person.in_unit ? 'In this unit' : 'Joins the unit'}
              </Badge>
            </span>
            <span className="text-caption text-ink-muted wrap-break-word">{person.email}</span>
          </div>
          <Button size="sm" variant="secondary" aria-label={`Add ${person.name}`} onClick={() => onPick(person)}>
            Add
          </Button>
        </li>
      ))}
    </ul>
  );
}

/**
 * Chooses a unit's leader and assistant leaders in one window (phase Q item
 * 7, the admin's): each one's place, "Not a leader" to step them down (they
 * stay in the unit), and anyone found by name or email added as a leader
 * (the first, when there is none) or an assistant leader. Save sends only
 * what changed, one by one; it stops at the first refusal and says why, and
 * when it's done it says who was signed out. Mount it only while it's open.
 * @param {{ unit: { id: string, name: string, kind: string | null, leaders: { id: string, name: string, position: string }[] }, onClose: () => void }} props
 */
export function ChooseLeadersDialog({ unit, onClose }) {
  const toast = useToast();
  const setMember = useSetUnitMember(unit.id);
  const [rows, setRows] = useState(() => unit.leaders.map((leader) => ({ ...leader, saved: leader.position })));
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState(null);
  const [justAdded, setJustAdded] = useState(null);
  const addedRef = useRef(null);
  const signedOut = useRef([]);

  useEffect(() => {
    if (justAdded) addedRef.current?.focus();
  }, [justAdded]);

  const place = (id, position) => setRows((current) => current.map((row) => (row.id === id ? { ...row, position } : row)));
  const pick = (person) => {
    const position = rows.some((row) => row.position === 'leader') ? 'assistant' : 'leader';
    setRows((current) => [...current, { id: person.id, name: person.name, position, saved: person.position }]);
    setJustAdded(person.id);
  };

  const save = async () => {
    const changes = rows.filter(changed);
    if (changes.length === 0) return onClose();
    setSaving(true);
    setFailure(null);
    for (const row of changes) {
      try {
        const result = await setMember.mutateAsync({ userId: row.id, position: row.position });
        if (result.signedOut) signedOut.current.push(row.name);
        setRows((current) => current.map((each) => (each.id === row.id ? { ...each, saved: row.position } : each)));
      } catch (error) {
        setFailure({ name: row.name, error });
        setSaving(false);
        return;
      }
    }
    toast.success(savedWords(signedOut.current));
    onClose();
  };

  return (
    <Modal title={`Choose leaders for ${unit.name}`} isOpen onOpenChange={(open) => !open && !saving && onClose()}>
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5 text-ui text-ink-muted">
          <p>Leaders and assistant leaders add and remove the unit’s members.</p>
          {unit.kind === 'follow_up' && (
            <p>Someone new to the Follow-up unit is signed out, and signs in again with a code sent to their email.</p>
          )}
        </div>
        {failure && (
          <Alert variant="error">
            <p>{`Couldn’t save ${failure.name}’s place. ${errorMessage(failure.error)}`}</p>
          </Alert>
        )}
        {rows.length === 0 ? (
          <p className="text-ui text-ink-muted">No leader yet.</p>
        ) : (
          <ul className={LIST} aria-label="Leaders">
            {rows.map((row) => (
              <li key={row.id} className="px-3 py-3">
                <RadioGroup
                  ref={row.id === justAdded ? addedRef : undefined}
                  label={row.name}
                  options={PLACES}
                  value={row.position}
                  onChange={(position) => place(row.id, position)}
                />
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-col gap-3">
          <div role="search" aria-label="Find someone to lead">
            <SearchInput label="Find someone" placeholder="Name or email" onSearch={setSearch} />
          </div>
          <LeaderSearchResults unitId={unit.id} search={search} listed={new Set(rows.map((row) => row.id))} onPick={pick} />
        </div>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={save} loading={saving}>
            Save leaders
          </Button>
        </div>
      </div>
    </Modal>
  );
}
