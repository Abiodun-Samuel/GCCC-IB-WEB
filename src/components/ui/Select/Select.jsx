import { ChevronDown, Search } from 'lucide-react';
import {
  Autocomplete,
  Button,
  FieldError,
  Input,
  Label,
  ListLayout,
  ListBox,
  ListBoxItem,
  Popover,
  SearchField,
  Select as AriaSelect,
  SelectValue,
  Virtualizer,
  useFilter,
} from 'react-aria-components';
import { cn } from '@/lib/cn';
import { CONTROL_HEIGHT, CONTROL_ROW, FIELD_LOOK, POPOVER_SURFACE, TOUCH_HEIGHT } from '../controlSize';
import { FIELD_ERROR_CLASSES, FieldErrorText } from '../FormField/FieldErrorText';
import { OptionalMark } from '../FormField/OptionalMark';

// Long lists (countries, time zones) only render the rows in view (react.md:
// virtualize lists over about 100 rows). Virtualized rows are a fixed 40px
// (the layout needs one height for mouse and touch alike); short lists use the
// compact row.
const VIRTUALIZE_AFTER = 100;
// Past this many options a search box sits above them (owner, 2026-12-13:
// "dropdowns components should have search functionality").
const SEARCH_AFTER = 4;
const OPTION_CLASSES =
  'flex cursor-pointer items-center rounded-inner px-3 text-control text-ink outline-none pointer-coarse:text-base data-[focused]:bg-surface-muted data-[selected]:bg-accent-soft data-[selected]:font-semibold data-[selected]:text-accent';

/**
 * A dropdown to pick one option, or several (accessible, keyboard friendly).
 * Use with a React Hook Form Controller, passing its field.ref as `ref` so
 * errors can focus it.
 * @param {{ ref?: React.Ref<HTMLButtonElement>, label: string, options: { value: string, label: string }[], value: string | string[] | null, onChange: (value: string | string[]) => void, selectionMode?: 'single' | 'multiple', error?: string, placeholder?: string, isDisabled?: boolean, optional?: boolean, className?: string }} props
 *   `optional` adds " (optional)" to the label. With `selectionMode="multiple"`
 *   the value is an array, the list stays open while choosing, and the
 *   button shows every choice. With more than 4 options a search box above
 *   them narrows the list as you type ("Nothing matches" when none do); it
 *   takes focus when the list opens, and the arrow keys and Enter still pick.
 */
export function Select({
  ref,
  label,
  options,
  value,
  onChange,
  selectionMode = 'single',
  error,
  placeholder = 'Choose…',
  isDisabled = false,
  optional = false,
  className,
}) {
  return (
    <AriaSelect
      selectionMode={selectionMode}
      value={selectionMode === 'multiple' ? (value ?? []) : (value ?? null)}
      onChange={(key) => onChange(Array.isArray(key) ? key.map(String) : String(key))}
      isInvalid={Boolean(error)}
      isDisabled={isDisabled}
      placeholder={placeholder}
      className={cn('flex flex-col gap-1.5', className)}
    >
      <Label className="text-ui font-medium text-ink">
        {label}
        {optional && <OptionalMark />}
      </Label>
      <Button
        ref={ref}
        className={cn(
          'flex w-full items-center justify-between gap-2 px-3.5 py-1.5 text-left transition-colors duration-150',
          CONTROL_HEIGHT.md,
          TOUCH_HEIGHT,
          FIELD_LOOK,
          'data-[focus-visible]:border-focus data-[pressed]:border-focus',
          error && 'border-danger-solid hover:border-danger-solid',
        )}
      >
        <SelectValue className="truncate data-[placeholder]:text-ink-subtle" />
        <ChevronDown className="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
      </Button>
      <FieldError className={FIELD_ERROR_CLASSES}>
        <FieldErrorText>{error}</FieldErrorText>
      </FieldError>
      <Popover className={cn('flex w-(--trigger-width) flex-col', POPOVER_SURFACE)}>
        {options.length > SEARCH_AFTER ? (
          <SearchableOptions label={label} options={options} />
        ) : (
          <Options options={options} />
        )}
      </Popover>
    </AriaSelect>
  );
}

/** The options, virtualized when there are many. */
function Options({ options, emptyState }) {
  const list = (rowClasses) => (
    <ListBox
      items={options}
      renderEmptyState={emptyState}
      className="max-h-72 overflow-auto p-1 outline-none"
    >
      {(option) => (
        <ListBoxItem id={option.value} textValue={option.label} className={cn(OPTION_CLASSES, rowClasses)}>
          {option.label}
        </ListBoxItem>
      )}
    </ListBox>
  );

  return options.length > VIRTUALIZE_AFTER ? (
    <Virtualizer layout={ListLayout} layoutOptions={{ rowHeight: 40 }}>
      {list('h-10')}
    </Virtualizer>
  ) : (
    list(`py-1.5 ${CONTROL_ROW}`)
  );
}

/** A search box over the options; what it matches is anywhere in an option's words, accents and case aside. */
function SearchableOptions({ label, options }) {
  const { contains } = useFilter({ sensitivity: 'base' });

  return (
    <Autocomplete filter={contains}>
      {/* The list just opened at the person's own press: the search box is where they type next, as react-aria's searchable select does. */}
      {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
      <SearchField aria-label={`Search ${label.toLowerCase()}`} autoFocus className="relative m-1 mb-0">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
          aria-hidden="true"
        />
        <Input
          placeholder="Search…"
          className={cn(
            'w-full rounded-inner border border-line bg-surface py-1.5 pr-3 pl-9 text-control text-ink outline-none placeholder:text-ink-subtle pointer-coarse:text-base',
            CONTROL_ROW,
            'focus:border-focus [&::-webkit-search-cancel-button]:hidden',
          )}
        />
      </SearchField>
      <Options
        options={options}
        emptyState={() => <p className="px-3 py-2 text-ui text-ink-muted">Nothing matches</p>}
      />
    </Autocomplete>
  );
}
