import { useId } from 'react';
import { CheckboxGroup as AriaCheckboxGroup, Checkbox as AriaCheckbox, FieldError, Label } from 'react-aria-components';
import { cn } from '@/lib/cn';
import { CONTROL_HEIGHT, TOUCH_HEIGHT } from '../controlSize';
import { FIELD_ERROR_CLASSES, FieldErrorText } from '../FormField/FieldErrorText';
import { TickBox } from './Checkbox';

/** The tiles' grid, and its skeleton's. */
export const CHOICES_GRID = 'grid gap-3 sm:grid-cols-2';

function Choice({ option: { value, label, description }, ref }) {
  const descriptionId = useId();
  return (
    <AriaCheckbox
      value={value}
      inputRef={ref}
      // Its name is its label alone; the second line describes it.
      aria-label={label}
      aria-describedby={description ? descriptionId : undefined}
      className={cn(
        'group flex cursor-pointer items-start gap-3 rounded-control border border-line bg-surface px-3.5 py-2 transition-colors hover:border-line-strong hover:bg-surface-muted data-[selected]:border-accent data-[selected]:bg-accent-soft',
        CONTROL_HEIGHT.md,
        TOUCH_HEIGHT,
      )}
    >
      <TickBox />
      <span className="flex min-w-0 flex-col">
        <span className="text-control text-ink pointer-coarse:text-base">{label}</span>
        {description && (
          <span id={descriptionId} className="text-caption text-ink-muted">
            {description}
          </span>
        )}
      </span>
    </AriaCheckbox>
  );
}

/**
 * Tick boxes for picking any number of a few options, each on a tile that can
 * say what it means. For one of them use RadioGroup; for a long list, a Select
 * with `selectionMode="multiple"`.
 * @param {{ ref?: React.Ref<HTMLInputElement>, label: string, options: { value: string, label: string, description?: string }[], value: string[], onChange: (value: string[]) => void, error?: string }} props
 *   `ref` lands on the first box, so a form can focus the group.
 */
export function CheckboxGroup({ ref, label, options, value, onChange, error }) {
  return (
    <AriaCheckboxGroup value={value} onChange={onChange} isInvalid={Boolean(error)} className="flex flex-col gap-1.5">
      <Label className="text-ui font-medium text-ink">{label}</Label>
      <div className={CHOICES_GRID}>
        {options.map((option, index) => (
          <Choice key={option.value} option={option} ref={index === 0 ? ref : undefined} />
        ))}
      </div>
      <FieldError className={FIELD_ERROR_CLASSES}>
        <FieldErrorText>{error}</FieldErrorText>
      </FieldError>
    </AriaCheckboxGroup>
  );
}
