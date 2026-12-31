import { FieldError, Label, Radio, RadioGroup as AriaRadioGroup } from 'react-aria-components';
import { cn } from '@/lib/cn';
import { FIELD_ERROR_CLASSES, FieldErrorText } from '../FormField/FieldErrorText';
import { OptionalMark } from '../FormField/OptionalMark';
import { CONTROL_HEIGHT, TOUCH_HEIGHT } from '../controlSize';

/**
 * A group of radio buttons (pick one). Arrow keys move the choice.
 * @param {{ ref?: React.Ref<HTMLInputElement>, label: string, options: { value: string, label: string }[], value: string | null, onChange: (value: string) => void, error?: string, optional?: boolean, orientation?: 'horizontal' | 'vertical' }} props
 *   `optional` adds " (optional)" to the label; `ref` lands on the first choice, so a form can focus the group.
 */
export function RadioGroup({
  ref,
  label,
  options,
  value,
  onChange,
  error,
  optional = false,
  orientation = 'horizontal',
}) {
  return (
    <AriaRadioGroup
      value={value ?? null}
      onChange={onChange}
      isInvalid={Boolean(error)}
      orientation={orientation}
      className="flex flex-col gap-1.5"
    >
      <Label className="text-ui font-medium text-ink">
        {label}
        {optional && <OptionalMark />}
      </Label>
      <div className={cn('flex flex-wrap gap-3', orientation === 'vertical' && 'flex-col')}>
        {options.map((option, index) => (
          <Radio
            key={option.value}
            value={option.value}
            // The group takes the focus on its first choice (a form's error, React Hook Form's setFocus).
            inputRef={index === 0 ? ref : undefined}
            className={`group flex cursor-pointer items-center gap-2.5 rounded-control border border-line bg-surface px-3.5 py-1.5 transition-colors hover:border-line-strong hover:bg-surface-muted data-[selected]:border-accent data-[selected]:bg-accent-soft data-[focus-visible]:outline-2 data-[focus-visible]:outline-offset-1 data-[focus-visible]:outline-focus ${CONTROL_HEIGHT.md} ${TOUCH_HEIGHT}`}
          >
            <span
              className="grid size-4 shrink-0 place-items-center rounded-full ring-[1.5px] ring-ink-subtle group-data-[selected]:ring-accent"
              aria-hidden="true"
            >
              <span className="size-2 rounded-full bg-accent opacity-0 group-data-[selected]:opacity-100" />
            </span>
            <span className="text-control text-ink pointer-coarse:text-base">{option.label}</span>
          </Radio>
        ))}
      </div>
      <FieldError className={FIELD_ERROR_CLASSES}>
        <FieldErrorText>{error}</FieldErrorText>
      </FieldError>
    </AriaRadioGroup>
  );
}
