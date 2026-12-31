import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';
import { Button } from '../Button/Button';
import { Checkbox } from '../Checkbox/Checkbox';
import { Skeleton } from '../Skeleton/Skeleton';

/**
 * The bar's own width decides its layout (`@container`), not the screen's: a
 * menu beside the page takes room too. As tall ticked as not (a button's
 * height and its space), so the rows never move; `px-4` puts its box over theirs.
 */
const BAR = '@container border-b border-line';
const ALONE = 'overflow-hidden rounded-control border';
const ROW = 'flex min-h-13 flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 pointer-coarse:min-h-14.5';

/**
 * How much of the page is ticked, for `onPage`: rows ticked on other pages don't count.
 * @template T
 * @param {T[]} rows those on the page that can be ticked
 * @param {(row: T) => boolean} isTicked
 * @returns {'none' | 'some' | 'all'}
 */
export function tickedOnPage(rows, isTicked) {
  const ticked = rows.filter(isTicked).length;
  if (ticked === 0) return 'none';
  return ticked === rows.length ? 'all' : 'some';
}

/**
 * The buttons go with the ticks, and the keyboard's place with them when it
 * was on one, or on a dialog one opened: this gives it to the box instead.
 * @param {boolean} ticked whether anything is
 * @returns {React.RefObject<HTMLInputElement | null>} for the box
 */
function usePlaceKept(ticked) {
  const box = useRef(null);
  const wasTicked = useRef(ticked);

  useEffect(() => {
    const emptied = wasTicked.current && !ticked;
    wasTicked.current = ticked;
    if (!emptied) return undefined;
    // By the next frame the dialog that asked has closed, and the browser has dropped the place it lost.
    const frame = requestAnimationFrame(() => {
      if (document.activeElement === document.body) box.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [ticked]);

  return box;
}

/**
 * The top of a table whose rows can be ticked (Table's `toolbar`): a box for
 * everything on the page, and once anything is ticked, how many, Clear, and
 * what to do with them. On one line where there's room; on a phone the
 * buttons share the width below.
 * @param {{
 *   label: string,
 *   onPage: 'none' | 'some' | 'all',
 *   onSelectPage: (on: boolean) => void,
 *   selected: string | null,
 *   onClear: () => void,
 *   allLabel?: string,
 *   standalone?: boolean,
 *   children: React.ReactNode,
 * }} props `label` names the bar ("Selected forms"); `onPage` from tickedOnPage; `selected` is how many, in words
 *   ("3 forms"), or null for none; `children` are the buttons (size `sm`), the likeliest first. `allLabel`: the
 *   box's words on a page that shows everything at once. `standalone`: a box of its own, over lists that aren't one
 *   table (Notifications' days).
 */
export function SelectionBar({ label, onPage, onSelectPage, selected, onClear, allLabel = 'Select all on this page', standalone = false, children }) {
  const box = usePlaceKept(selected !== null);

  return (
    <section aria-label={label} className={cn(BAR, standalone && ALONE, 'bg-surface')}>
      <div className={cn(ROW, 'transition-colors', selected && 'bg-accent-soft')}>
        <Checkbox ref={box} isSelected={onPage === 'all'} isIndeterminate={onPage === 'some'} onChange={onSelectPage}>
          {/* Once some are ticked, the words show only where the buttons leave room for them. */}
          <span className={cn(selected && 'sr-only @4xl:not-sr-only')}>{allLabel}</span>
        </Checkbox>
        {selected && (
          <>
            <span aria-hidden="true" className="hidden h-5 w-px bg-line-strong @4xl:block" />
            <span className="text-ui font-semibold text-ink">{`${selected} selected`}</span>
            <Button size="xs" variant="ghost" className="-mr-2 ml-auto px-2 @2xl:mx-0" onClick={onClear}>
              <X className="size-3.5" aria-hidden="true" />
              Clear
            </Button>
            <div className="flex w-full flex-wrap gap-2 pb-1 *:grow *:basis-[calc(50%-0.25rem)] *:whitespace-nowrap @2xl:ml-auto @2xl:w-auto @2xl:pb-0 @2xl:*:grow-0 @2xl:*:basis-auto">
              {children}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

/** The bar's shape while the list loads: its tick box and words. */
export function SelectionBarSkeleton({ standalone = false }) {
  return (
    <div aria-hidden="true" data-selection-bar-skeleton="" className={cn(BAR, standalone && ALONE, 'bg-surface')}>
      <div className={ROW}>
        <Skeleton className="size-5" />
        <Skeleton className="h-4 w-40" />
      </div>
    </div>
  );
}
