import { RadioField, SelectField } from '../FormControls/FormControls';

const OPTIONS = [
  { value: 'one', label: 'Hand them to one person' },
  { value: 'share', label: 'Share them across everyone who gets new first timers' },
];

/**
 * Who takes someone's open people when they stop working with people (an
 * account deactivated, or someone leaving the Follow-up unit): one person,
 * or shared across everyone who gets new first timers. Works inside a React
 * Hook Form form with fields `handover` ('one' | 'share') and `hand_people_to`.
 * @param {{
 *   control: import('react-hook-form').Control,
 *   handover: 'one' | 'share',
 *   takers: { value: string, label: string }[],
 *   takersLoading?: boolean,
 * }} props `handover`: the form's current choice (watched), which shows or
 *   hides the picker; `takersLoading` keeps the picker disabled until its options arrive.
 */
export function HandoverFields({ control, handover, takers, takersLoading = false }) {
  return (
    <>
      <RadioField control={control} name="handover" label="Their people" options={OPTIONS} />
      {handover === 'one' && (
        <SelectField control={control} name="hand_people_to" label="Hand them to" options={takers} isDisabled={takersLoading} />
      )}
    </>
  );
}
