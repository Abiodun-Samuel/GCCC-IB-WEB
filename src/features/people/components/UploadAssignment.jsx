import { RadioGroup } from '@/components/ui/RadioGroup/RadioGroup';
import { Select } from '@/components/ui/Select/Select';
import { useAssignees } from '../api/usePeople';

const CHOICES = [
  { value: 'me', label: 'Me' },
  { value: 'account', label: 'One person' },
  { value: 'share', label: 'Share across everyone who gets new first timers' },
];

/**
 * Who an upload's rows go to, unless a row names its own follow-up person
 * (phase 2B design 6.2): the uploader, one person, or shared across the
 * Follow-up members who get new first timers (ADR 0022). Leaders choose; a
 * member's rows go to themselves.
 * @param {{ isLeader: boolean, choice: { assign: string, user_id?: string }, onChange: (choice: object) => void, errors: Record<string, string | undefined> }} props
 */
export function UploadAssignment({ isLeader, choice, onChange, errors }) {
  const assignees = useAssignees();

  if (!isLeader) {
    return (
      <p className="text-ui text-ink-muted">
        They’ll be assigned to you, or to the follow-up person a row names.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <RadioGroup
        label="Who gets them"
        options={CHOICES}
        value={choice.assign}
        onChange={(assign) => onChange({ assign })}
        error={errors.assign}
      />
      {choice.assign === 'account' && (
        <Select
          label="Person"
          options={(assignees.data ?? []).map((account) => ({ value: account.id, label: account.name }))}
          value={choice.user_id ?? ''}
          onChange={(userId) => onChange({ ...choice, user_id: userId })}
          placeholder="Choose someone"
          isDisabled={assignees.isPending}
          error={errors.user_id}
        />
      )}
      <p className="text-caption text-ink-muted">
        A row that names a follow-up person goes to them either way.
      </p>
    </div>
  );
}
