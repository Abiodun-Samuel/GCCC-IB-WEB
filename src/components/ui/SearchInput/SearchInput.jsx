import { Search, X } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { Button } from '../Button/Button';
import { CONTROL_HEIGHT, CONTROL_STRIP, FIELD_LOOK, TOUCH_HEIGHT } from '../controlSize';

/**
 * A search box with a Search button (UI polish round 2, item 10): nothing is
 * searched while typing; Search or Enter sends the trimmed text, and Clear
 * empties the box and searches for everything. Put it inside the page's
 * `role="search"` area.
 * @param {{ label: string, placeholder?: string, defaultValue?: string, onSearch: (value: string) => void, className?: string }} props
 *   `label` is shown above the box, like the filters beside it.
 */
export function SearchInput({ label, placeholder, defaultValue = '', onSearch, className }) {
  const id = useId();
  const field = useRef(null);
  const [text, setText] = useState(defaultValue);

  const submit = (event) => {
    event.preventDefault();
    onSearch(text.trim());
  };

  const clear = () => {
    setText('');
    onSearch('');
    field.current?.focus();
  };

  return (
    <form noValidate onSubmit={submit} className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-ui font-medium text-ink">
        {label}
      </label>
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
          <input
            ref={field}
            id={id}
            type="search"
            enterKeyHint="search"
            value={text}
            placeholder={placeholder}
            onChange={(event) => setText(event.target.value)}
            className={cn(
              // Room on the right for the clear button (CONTROL_STRIP), while there is one.
              text ? 'pr-10 pointer-coarse:pr-11' : 'pr-3.5',
              'block w-full py-1.5 pl-10 text-ellipsis transition-colors duration-150 placeholder:text-ink-subtle [&::-webkit-search-cancel-button]:appearance-none',
              CONTROL_HEIGHT.md,
              TOUCH_HEIGHT,
              FIELD_LOOK,
            )}
          />
          {text && (
            <button
              type="button"
              onClick={clear}
              aria-label="Clear search"
              className={`absolute inset-y-0 right-0 grid place-items-center rounded-r-control text-ink-subtle hover:text-ink ${CONTROL_STRIP}`}
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </div>
    </form>
  );
}
