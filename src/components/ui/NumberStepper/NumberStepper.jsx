import { Minus, Plus } from 'lucide-react';
import { Button, FieldError, Group, I18nProvider, Input, Label, NumberField, Text } from 'react-aria-components';
import { cn } from '@/lib/cn';
import { CONTROL_HEIGHT, CONTROL_SQUARE_LG, FIELD_LOOK, FOCUS_OUTLINE } from '../controlSize';
import { FIELD_ERROR_CLASSES, FieldErrorText } from '../FormField/FieldErrorText';
import { OptionalMark } from '../FormField/OptionalMark';

// Whole numbers, grouped as the UK writes them ("1,200").
const WHOLE = { maximumFractionDigits: 0 };

const STEP = cn(
  // The large field's own height with a mouse or a finger (its 1px border overlapped), for counting at the door.
  `flex shrink-0 items-center justify-center rounded-inner text-ink-muted ${CONTROL_SQUARE_LG} -my-px`,
  'hover:bg-surface-muted hover:text-ink data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40',
  FOCUS_OUTLINE,
);

/**
 * A whole number to type, or to step with − and + (phase M: the service
 * counts). Large (44px) with a mouse or a finger. The arrow keys step it
 * too. An emptied field reports null.
 * @param {{
 *   ref?: React.Ref<HTMLInputElement>,
 *   label: string,
 *   value: number | null,
 *   onChange: (value: number | null) => void,
 *   minValue?: number,
 *   maxValue?: number,
 *   error?: string,
 *   hint?: string,
 *   optional?: boolean,
 *   name?: string,
 *   className?: string,
 * }} props `minValue` defaults to 0; the buttons are named "Decrease …" and "Increase …" with the label.
 */
export function NumberStepper({ ref, label, value, onChange, minValue = 0, maxValue, error, hint, optional = false, name, className }) {
  return (
    <I18nProvider locale="en-GB">
      <NumberField
        value={value ?? Number.NaN}
        onChange={(next) => onChange(Number.isNaN(next) ? null : next)}
        minValue={minValue}
        maxValue={maxValue}
        step={1}
        formatOptions={WHOLE}
        isInvalid={Boolean(error)}
        // Scrolling the page with the pointer over the field in use would otherwise change its number.
        isWheelDisabled
        name={name}
        className={cn('flex flex-col gap-1.5', className)}
      >
        <Label className="text-ui font-medium text-ink">
          {label}
          {optional && <OptionalMark />}
        </Label>
        <Group
          className={cn(
            'flex w-full items-center gap-1 px-0.5 transition-colors duration-150',
            CONTROL_HEIGHT.lg,
            FIELD_LOOK,
            'data-[focus-within]:border-focus',
            error && 'border-danger-solid hover:border-danger-solid',
          )}
        >
          <Button slot="decrement" className={STEP}>
            <Minus className="size-5" aria-hidden="true" />
          </Button>
          <Input
            ref={ref}
            className="min-w-0 flex-1 bg-transparent text-center text-section font-semibold text-ink tabular-nums outline-none"
          />
          <Button slot="increment" className={STEP}>
            <Plus className="size-5" aria-hidden="true" />
          </Button>
        </Group>
        {hint && (
          <Text slot="description" className="text-caption text-ink-muted">
            {hint}
          </Text>
        )}
        <FieldError className={FIELD_ERROR_CLASSES}>
          <FieldErrorText>{error}</FieldErrorText>
        </FieldError>
      </NumberField>
    </I18nProvider>
  );
}
