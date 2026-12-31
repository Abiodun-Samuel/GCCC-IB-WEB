import { Link } from '@/components/ui/Link/Link';
import { Select } from '@/components/ui/Select/Select';
import { FIRST_TIMERS_PATH, MEMBERS_PATH } from '@/features/people';
import { useUnits } from '@/features/units';
import { PEOPLE } from '../hooks/useAudience';
import { EMAIL_LIST } from '../hooks/useEmailList';
import { AUDIENCES, audienceLabel } from '../utils/labels';
import { AudienceCount } from './AudienceCount';
import { EmailListField } from './EmailListField';

const OPTIONS = [{ value: PEOPLE, label: 'People you choose' }, ...AUDIENCES, { value: EMAIL_LIST, label: audienceLabel(EMAIL_LIST) }];

/** Mounted only when a unit is asked for, so the units load only then. */
function UnitSelect({ unitId, onChange, error }) {
  const units = useUnits();

  return (
    <Select
      label="Unit"
      placeholder={units.isError ? 'Couldn’t load the units' : 'Choose a unit'}
      options={(units.data ?? []).map((unit) => ({ value: unit.id, label: unit.name }))}
      value={unitId}
      onChange={onChange}
      isDisabled={!units.isSuccess}
      error={error}
    />
  );
}

/**
 * Who an admin's email goes to (phase Q, ADR 0049): the people they chose,
 * everyone, or one group, and how many of it will get it; or a list of
 * emails they type or upload (ADR 0064).
 * @param {{ audience: ReturnType<typeof import('../hooks/useAudience').useAudience>, hasPeople: boolean }} props
 */
export function AudienceField({ audience, hasPeople }) {
  const { to, unitId, group, list, count, error } = audience;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Who it goes to" placeholder="Choose who it goes to" options={OPTIONS} value={to} onChange={audience.choose} error={error.to} />
        {to === 'unit' && <UnitSelect unitId={unitId} onChange={audience.chooseUnit} error={error.unit} />}
      </div>
      {group && (to !== 'unit' || unitId) && <AudienceCount count={count} of="group" />}
      {list && <EmailListField list={list} />}
      {to === PEOPLE && !hasPeople && (
        <p className="text-ui text-ink-muted">
          Tick the people on <Link to={FIRST_TIMERS_PATH}>First timers</Link> or <Link to={MEMBERS_PATH}>Members</Link>, then pick Send email.
        </p>
      )}
    </div>
  );
}
