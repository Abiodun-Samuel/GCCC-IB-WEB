import { SelectField } from '../FormControls/FormControls';
import { OptionalMark } from '../FormField/OptionalMark';

const DAYS = Array.from({ length: 31 }, (_, index) => ({ value: String(index + 1), label: String(index + 1) }));
const MONTHS = Array.from({ length: 12 }, (_, index) => ({
  value: String(index + 1),
  label: new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2000, index, 1))),
}));

/** Years from this one back 100, for a birthday with its year. */
const YEARS = Array.from({ length: 101 }, (_, index) => {
  const year = String(new Date().getFullYear() - index);
  return { value: year, label: year };
});

/**
 * "Date of birth" as a day and a month (parent spec 7.3: collect only what is
 * needed), side by side, and with `withYear` an optional year too (a Glory
 * Team member's profile, 2D item 1). Fields: birth_day, birth_month, birth_year.
 * @param {{ control: object, label: string, optional?: boolean, withYear?: boolean }} props
 */
export function BirthdayField({ control, label, optional = false, withYear = false }) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-ui font-medium text-ink">
        {label}
        {optional && <OptionalMark />}
      </legend>
      <div className={withYear ? 'grid grid-cols-2 gap-3 sm:grid-cols-3' : 'grid grid-cols-2 gap-3'}>
        <SelectField control={control} name="birth_day" label="Day" options={DAYS} placeholder="Day" />
        <SelectField control={control} name="birth_month" label="Month" options={MONTHS} placeholder="Month" />
        {withYear && <SelectField control={control} name="birth_year" label="Year" options={YEARS} placeholder="Year" optional />}
      </div>
    </fieldset>
  );
}
