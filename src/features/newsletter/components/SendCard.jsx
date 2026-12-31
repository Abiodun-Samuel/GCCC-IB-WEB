import { Controller, useWatch } from 'react-hook-form';
import { Alert } from '@/components/ui/Alert/Alert';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { CHOICES_GRID, CheckboxGroup } from '@/components/ui/Checkbox/CheckboxGroup';
import { Select } from '@/components/ui/Select/Select';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { AudienceCount, SendTimeFields } from '@/features/messages';
import { NEWSLETTER_GROUPS } from '../utils/labels';

const GROUP_CHOICES = NEWSLETTER_GROUPS.map(({ value, label, choice = label, description }) => ({ value, label: choice, description }));

/** The units, for picking any of them by name. */
function UnitsSelect({ units, value, onChange }) {
  return (
    <Select
      label="Units"
      optional
      selectionMode="multiple"
      placeholder={units.isError ? 'Couldn’t load the units' : 'Choose units by name'}
      options={(units.data ?? []).map((unit) => ({ value: unit.id, label: unit.name }))}
      value={value}
      onChange={onChange}
      isDisabled={!units.isSuccess}
    />
  );
}

/** Who it goes to: any of the church's groups and units, with how many of them will get it. */
function AudienceFields({ control, units, count, lostUnit }) {
  const { groups, unit_ids: unitIds } = useWatch({ control, name: 'audience' });
  // Kept in the order they're shown, however they were ticked.
  const inOrder = (ticked) => NEWSLETTER_GROUPS.map(({ value }) => value).filter((value) => ticked.includes(value));

  return (
    <>
      <Controller
        name="audience"
        control={control}
        render={({ field, fieldState }) => (
          <>
            <CheckboxGroup
              ref={field.ref}
              label="Who it goes to"
              options={GROUP_CHOICES}
              value={groups}
              onChange={(ticked) => field.onChange({ groups: inOrder(ticked), unit_ids: unitIds })}
              error={fieldState.error?.message}
            />
            <UnitsSelect units={units} value={unitIds} onChange={(ids) => field.onChange({ groups, unit_ids: ids })} />
          </>
        )}
      />
      {lostUnit && <Alert variant="warning">A unit this was for has been deleted, so it’s been taken off. Check who it goes to.</Alert>}
      {groups.includes('first_timers') && (
        <Alert variant="info">
          First timers didn’t ask for a newsletter, so they’re the likeliest to mark it as spam, which can hold up everyone’s. Each copy has a link to unsubscribe.
        </Alert>
      )}
      {groups.length + unitIds.length > 0 && <AudienceCount count={count} of="groups" />}
    </>
  );
}

/**
 * The last part of writing a newsletter (ADR 0067, ADR 0069): who it goes to,
 * how many that is, when, and the button. They're together so that whoever
 * presses it sees who gets it.
 * @param {{ control: object, today: string, units: object, count: object, lostUnit: boolean, isDisabled: boolean, isChecking: boolean }} props
 *   `units` and `count` are queries; `lostUnit`: one it was for has been deleted
 */
export function SendCard({ control, today, units, count, lostUnit, isDisabled, isChecking }) {
  const when = useWatch({ control, name: 'when' });

  return (
    <Card className="flex flex-col gap-5">
      <AudienceFields control={control} units={units} count={count} lostUnit={lostUnit} />
      <SendTimeFields control={control} today={today} />
      <Button type="submit" className="sm:self-end" disabled={isDisabled} loading={isChecking}>
        {when === 'later' ? 'Schedule' : 'Send now'}
      </Button>
    </Card>
  );
}

/** The same while the newsletter loads: a tile a group, the units, the count, when, and the button. */
export function SendCardSkeleton() {
  return (
    <Card aria-hidden="true" data-send-to-skeleton="" className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <Skeleton className="h-4 w-28" />
        <div className={CHOICES_GRID}>
          {NEWSLETTER_GROUPS.map(({ value }) => (
            <Skeleton key={value} data-skeleton-choice="" className="h-14 w-full" />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Skeleton className="h-4 w-16" />
        <Skeleton control="md" className="w-full" />
      </div>
      <Skeleton className="h-16 w-full" />
      <div className="flex flex-col gap-1.5">
        <Skeleton className="h-4 w-24" />
        <div className="flex gap-3">
          <Skeleton control="md" className="w-20" />
          <Skeleton control="md" className="w-20" />
        </div>
      </div>
      <Skeleton control="md" className="w-full sm:w-28 sm:self-end" />
    </Card>
  );
}
