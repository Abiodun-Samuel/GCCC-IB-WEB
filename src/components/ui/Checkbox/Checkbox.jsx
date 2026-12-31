import { Check, Minus } from 'lucide-react';
import { useId } from 'react';
import { Checkbox as AriaCheckbox } from 'react-aria-components';
import { cn } from '@/lib/cn';
import { FIELD_ERROR_CLASSES, FieldErrorText } from '../FormField/FieldErrorText';
import { CONTROL_ROW } from '@/components/ui/controlSize';

/**
 * The box itself, drawn from the state of the react-aria Checkbox it's in
 * (which has the class `group`), so a tick looks the same everywhere: beside
 * its label, or alone on a card.
 * @param {{ isIndeterminate?: boolean, className?: string }} props
 */
export function TickBox({ isIndeterminate = false, className }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-5 shrink-0 items-center justify-center rounded-inner border border-line-strong bg-surface transition-colors group-data-[focus-visible]:outline-2 group-data-[focus-visible]:outline-offset-1 group-data-[focus-visible]:outline-focus group-data-[invalid]:border-danger-solid group-data-[selected]:border-action group-data-[selected]:bg-action group-data-[indeterminate]:border-action group-data-[indeterminate]:bg-action',
        className,
      )}
    >
      {isIndeterminate ? (
        <Minus className="size-3.5 text-on-action" strokeWidth={3} />
      ) : (
        <Check className="size-3.5 text-on-action opacity-0 group-data-[selected]:opacity-100" strokeWidth={3} />
      )}
    </span>
  );
}

/**
 * A tick box with its label (the label is `children` and can wrap), and an
 * error linked to the box. Use with a React Hook Form Controller, passing its
 * field.ref as `ref` (it lands on the box, so an error can focus it).
 * @param {{
 *   ref?: React.Ref<HTMLInputElement>,
 *   children: React.ReactNode,
 *   isSelected: boolean,
 *   isIndeterminate?: boolean,
 *   onChange: (selected: boolean) => void,
 *   error?: string,
 *   name?: string,
 *   isDisabled?: boolean,
 *   className?: string,
 * }} props `isIndeterminate`: some of what it stands for is ticked, not all (a bar, in place of the tick)
 */
export function Checkbox({ ref, children, isSelected, isIndeterminate = false, onChange, error, name, isDisabled = false, className }) {
  const errorId = useId();

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <AriaCheckbox
        inputRef={ref}
        isSelected={isSelected}
        isIndeterminate={isIndeterminate}
        onChange={onChange}
        isInvalid={Boolean(error)}
        isDisabled={isDisabled}
        name={name}
        aria-describedby={error ? errorId : undefined}
        className={`group flex cursor-pointer items-start gap-3 py-1.75 text-ui text-ink pointer-coarse:py-2.75 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-60 ${CONTROL_ROW}`}
      >
        <TickBox isIndeterminate={isIndeterminate} />
        <span>{children}</span>
      </AriaCheckbox>
      {error && (
        <p id={errorId} className={FIELD_ERROR_CLASSES}>
          <FieldErrorText>{error}</FieldErrorText>
        </p>
      )}
    </div>
  );
}
