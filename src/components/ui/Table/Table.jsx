import { useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { Checkbox } from '../Checkbox/Checkbox';

/**
 * Whether the element is wider inside than it shows, watched as its size
 * changes (phase O: a table scrolls sideways rather than stacking).
 * @param {React.RefObject<HTMLElement | null>} ref
 */
function useOverflows(ref) {
  const [overflows, setOverflows] = useState(false);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const measure = () => setOverflows(element.scrollWidth > element.clientWidth + 1);
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(element);
    if (element.firstElementChild) watcher.observe(element.firstElementChild);
    return () => watcher.disconnect();
  }, [ref]);

  return overflows;
}

/**
 * A data table, the same table at every width (owner, 2026-12-13: "keep the
 * table in all and make it scrollable horizontal"). It sits in a card that
 * scrolls sideways when the table is wider than the screen; while it does,
 * the scrolling box is a region named by the caption with a tab stop, so a
 * keyboard can scroll it too. Cells stay on one line, the first column
 * included, so a row reads across; a column of long text sets `wrap`.
 * @template T
 * @param {{
 *   caption: string,
 *   columns: { key: string, header: string, cell: (row: T) => React.ReactNode, primary?: boolean, wrap?: boolean }[],
 *   rows: T[],
 *   rowKey: (row: T) => string,
 *   captionVisible?: boolean,
 *   selection?: { selectedKeys: Set<string>, onChange: (keys: Set<string>) => void, rowLabel: (row: T) => string, isSelectable?: (row: T) => boolean } | { placeholder: React.ReactNode },
 *   toolbar?: React.ReactNode,
 *   scrollStop?: boolean,
 * }} props `primary` marks the column that names the row (in bold).
 *   `scrollStop={false}`: no tab stop when it scrolls, for a stand-in hidden
 *   from screen readers (TableSkeleton), which mustn't hold focus.
 *   `selection` adds a tick box at the start of each row, named by
 *   `rowLabel` ("Select Ada Okafor"); ticking reports the new set of keys.
 *   Keys of rows on other pages stay in the set. "Select all" is the `toolbar`'s
 *   (a SelectionBar): the top of the card, which stays put while the table scrolls.
 *   A row `isSelectable` says no to gets an empty cell instead of a box.
 *   `{ placeholder }` draws that in place of every box (TableSkeleton).
 */
export function Table({
  caption,
  columns,
  rows,
  rowKey,
  captionVisible = false,
  selection,
  toolbar,
  scrollStop = true,
}) {
  const scroller = useRef(null);
  const overflows = useOverflows(scroller);

  const toggle = (key, selected) => {
    const next = new Set(selection.selectedKeys);
    if (selected) next.add(key);
    else next.delete(key);
    selection.onChange(next);
  };

  const tickBox = (row) => {
    if (selection.placeholder) return selection.placeholder;
    if (selection.isSelectable && !selection.isSelectable(row)) return null;
    return (
      <Checkbox
        isSelected={selection.selectedKeys.has(rowKey(row))}
        onChange={(selected) => toggle(rowKey(row), selected)}
      >
        <span className="sr-only">{selection.rowLabel(row)}</span>
      </Checkbox>
    );
  };
  // The first column starts where the bar's words do, 12px after the boxes.
  const besideTicks = (index) => selection && index === 0 && 'pl-3';

  return (
    <div className="overflow-hidden rounded-control border border-line bg-surface">
      {toolbar}
      <div
        ref={scroller}
        data-scrolls=""
        className="overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
        {...(overflows && scrollStop ? { role: 'region', 'aria-label': caption, tabIndex: 0 } : {})}
      >
        <table className="w-full border-separate border-spacing-0 text-left text-ui">
          <caption className={captionVisible ? 'px-4 pt-4 pb-3 text-left font-semibold text-ink' : 'sr-only'}>
            {caption}
          </caption>
          <thead>
            <tr className="bg-surface-muted">
              {selection && (
                <th scope="col" className="w-9 border-b border-line py-3 pl-4">
                  <span className="sr-only">Select</span>
                </th>
              )}
              {columns.map((column, index) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cn(
                    'border-b border-line px-4 py-3 text-caption font-semibold tracking-wider whitespace-nowrap text-ink-subtle uppercase',
                    besideTicks(index),
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                className="transition-colors hover:bg-surface-muted [&:last-child>td]:border-b-0"
              >
                {selection && (
                  <td className="w-9 border-b border-line py-1 pl-4">
                    {tickBox(row)}
                  </td>
                )}
                {columns.map((column, index) => (
                  <td
                    key={column.key}
                    className={cn(
                      'border-b border-line px-4 py-3 align-middle text-ink',
                      column.wrap ? 'min-w-64 [overflow-wrap:anywhere]' : 'whitespace-nowrap',
                      column.primary && 'font-semibold',
                      besideTicks(index),
                    )}
                  >
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
