import { parseDate } from '@internationalized/date';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  DatePicker as AriaDatePicker,
  Button,
  Calendar,
  CalendarCell,
  CalendarGrid,
  DateInput,
  DateSegment,
  Dialog,
  FieldError,
  Group,
  Heading,
  I18nProvider,
  Label,
  Popover,
  Text,
} from 'react-aria-components';
import { cn } from '@/lib/cn';
import { CONTROL_CELL, CONTROL_HEIGHT, CONTROL_SQUARE_SM, FIELD_LOOK, FOCUS_OUTLINE, POPOVER_SURFACE, TOUCH_HEIGHT } from '../controlSize';
import { FIELD_ERROR_CLASSES, FieldErrorText } from '../FormField/FieldErrorText';
import { OptionalMark } from '../FormField/OptionalMark';

/** 'YYYY-MM-DD' to the date value react-aria works with, or null. */
const toCalendarDate = (iso) => (iso ? parseDate(iso) : null);

const ICON_BUTTON = cn(
  // On touch, buttons the field's own height overlap its 1px border, so the field doesn't grow.
  `flex shrink-0 items-center justify-center rounded-inner text-ink-muted hover:bg-surface-muted hover:text-ink ${CONTROL_SQUARE_SM} pointer-coarse:-my-px`,
  FOCUS_OUTLINE,
);

/**
 * A date field: type the day, month and year (day first, as in the UK and
 * Nigeria), or pick from a calendar. Works with plain 'YYYY-MM-DD' strings, so
 * forms and the API never see react-aria's date objects. Use with a React Hook
 * Form Controller, passing its field.ref as `ref` (it lands on the calendar
 * button, so an error can focus the field).
 * @param {{
 *   ref?: React.Ref<HTMLButtonElement>,
 *   label: string,
 *   value: string | null,
 *   onChange: (iso: string | null) => void,
 *   minValue?: string,
 *   maxValue?: string,
 *   error?: string,
 *   isRequired?: boolean,
 *   optional?: boolean,
 *   hint?: string,
 *   name?: string,
 *   className?: string,
 * }} props `minValue`/`maxValue` ('YYYY-MM-DD') limit both typing and the calendar;
 *   `optional` adds " (optional)" to the label and, with a date chosen, a button that clears it
 *   (react-aria only clears once every part is emptied); `hint` goes under the field, which it describes.
 */
export function DatePicker({ ref, label, value, onChange, minValue, maxValue, error, isRequired = false, optional = false, hint, name, className }) {
  return (
    <I18nProvider locale="en-GB">
      <AriaDatePicker
        value={toCalendarDate(value)}
        onChange={(date) => onChange(date ? date.toString() : null)}
        minValue={toCalendarDate(minValue) ?? undefined}
        maxValue={toCalendarDate(maxValue) ?? undefined}
        isInvalid={Boolean(error)}
        isRequired={isRequired}
        name={name}
        granularity="day"
        className={cn('flex flex-col gap-1.5', className)}
      >
        <Label className="text-ui font-medium text-ink">
          {label}
          {optional && <OptionalMark />}
        </Label>
        <Group
          className={cn(
            'flex w-full items-center gap-2 pr-0.5 pl-3.5 transition-colors duration-150',
            CONTROL_HEIGHT.md,
            TOUCH_HEIGHT,
            FIELD_LOOK,
            'data-[focus-within]:border-focus',
            error && 'border-danger-solid hover:border-danger-solid',
          )}
        >
          <DateInput className="flex flex-1 items-center">
            {(segment) => (
              <DateSegment
                segment={segment}
                // Each editable part is at least 24px a side (WCAG 2.2 target size).
                className="inline-flex min-h-6 min-w-6 items-center justify-center rounded-inner px-0.5 tabular-nums outline-none data-[focused]:bg-accent-soft data-[focused]:text-accent data-[placeholder]:text-ink-subtle data-[type=literal]:min-w-0 data-[type=literal]:px-0 data-[type=literal]:text-ink-muted"
              />
            )}
          </DateInput>
          {optional && value && (
            // slot={null}: not the picker's own button, which opens the calendar.
            <Button slot={null} aria-label={`Clear ${label}`} onPress={() => onChange(null)} className={ICON_BUTTON}>
              <X className="size-4.5" aria-hidden="true" />
            </Button>
          )}
          <Button ref={ref} aria-label="Open calendar" className={ICON_BUTTON}>
            <CalendarDays className="size-4.5" aria-hidden="true" />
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
        <Popover className={cn(POPOVER_SURFACE, 'p-3')}>
          <Dialog className="outline-none">
            <Calendar>
              <header className="mb-2 flex items-center justify-between gap-2">
                <Button slot="previous" className={ICON_BUTTON}>
                  <ChevronLeft className="size-4.5" aria-hidden="true" />
                </Button>
                <Heading className="text-ui font-semibold text-ink" />
                <Button slot="next" className={ICON_BUTTON}>
                  <ChevronRight className="size-4.5" aria-hidden="true" />
                </Button>
              </header>
              <CalendarGrid className="border-separate border-spacing-0.5">
                {(date) => (
                  <CalendarCell
                    date={date}
                    className={cn(
                      `flex items-center justify-center rounded-inner text-ui text-ink tabular-nums outline-none ${CONTROL_CELL}`,
                      'data-[hovered]:bg-surface-muted data-[outside-month]:hidden',
                      'data-[selected]:bg-action data-[selected]:font-semibold data-[selected]:text-on-action',
                      'data-[disabled]:cursor-not-allowed data-[disabled]:text-ink-subtle data-[disabled]:opacity-50',
                      'data-[focus-visible]:outline-2 data-[focus-visible]:outline-offset-1 data-[focus-visible]:outline-focus',
                    )}
                  />
                )}
              </CalendarGrid>
            </Calendar>
          </Dialog>
        </Popover>
      </AriaDatePicker>
    </I18nProvider>
  );
}
