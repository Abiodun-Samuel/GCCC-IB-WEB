import { Select } from '@/components/ui/Select/Select';
import { Switch } from '@/components/ui/Switch/Switch';
import { ALL, withAll } from '@/hooks/useListParams';
import { useAssignees } from '../api/usePeople';

/** The viewer's own people: the API's `filter[assigned_to]=me`. */
export const ME = 'me';
/** People nobody has yet (the first-timer form leaves them so when nobody receives first timers). */
const NOBODY = 'none';

/** Anyone, or nobody yet: for the Follow-up unit's members, who see every first timer (phase Q). */
export const UNASSIGNED_FILTER = withAll('Anyone', [{ value: NOBODY, label: 'Nobody' }]);

/**
 * The leaders' picker: anyone, nobody, or one account that follows people up;
 * and "Me" with `withMe`, on a list with no tab for the viewer's own.
 * @param {{ label: string, value: string, onChange: (value: string) => void, withMe?: boolean }} props
 */
export function AssigneePicker({ label, value, onChange, withMe = false }) {
  const assignees = useAssignees();
  const options = withAll('Anyone', [
    ...(withMe ? [{ value: ME, label: 'Me' }] : []),
    { value: NOBODY, label: 'Nobody' },
    ...(assignees.data ?? []).map((account) => ({ value: account.id, label: account.name })),
  ]);
  return <Select label={label} options={options} value={value} onChange={onChange} />;
}

/**
 * Who follows them up, as a people list's filter: leaders pick anyone, and
 * everyone else narrows to their own with a switch.
 * @param {{ isLeader: boolean, label: string, mineLabel: string, value: string, onChange: (value: string) => void }} props
 */
export function AssignedToFilter({ isLeader, label, mineLabel, value, onChange }) {
  if (isLeader) return <AssigneePicker label={label} value={value} onChange={onChange} withMe />;
  return (
    <div className="flex items-end">
      <Switch label={mineLabel} isSelected={value === ME} onChange={(on) => onChange(on ? ME : ALL)} />
    </div>
  );
}
