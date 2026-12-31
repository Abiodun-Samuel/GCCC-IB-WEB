import { Select } from '@/components/ui/Select/Select';
import { withAll } from '@/hooks/useListParams';
import { useUnits } from '../api/useUnits';

/**
 * The units a list of people filters by: any, or one of the church's.
 * @param {{ value: string, onChange: (value: string) => void }} props a unit's id, or ALL for any
 */
export function UnitFilter({ value, onChange }) {
  const units = useUnits();
  const options = withAll(
    'Any unit',
    (units.data ?? []).map((unit) => ({ value: unit.id, label: unit.name })),
  );
  return <Select label="Unit" options={options} value={value} onChange={onChange} />;
}
