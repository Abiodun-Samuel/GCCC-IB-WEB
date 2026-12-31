import { cn } from '@/lib/cn';
import { CONTROL_BLOCK } from '../controlSize';
import { Card } from '../Card/Card';
import { Panel } from '../Panel/Panel';
import { Table } from '../Table/Table';

/**
 * One placeholder block, sized by `className` to match what it stands in for.
 * Loading states mirror the loaded layout (components.md), so prefer
 * TableSkeleton, FormSkeleton or InfoCardSkeleton for whole sections.
 * @param {{ as?: 'div' | 'span', className?: string, control?: 'md' | 'sm' } & React.ComponentProps<'div'>} props
 *   `as="span"` inside a line of words (a heading, a banner's line), give it `inline-block`.
 *   `control`: it stands in for a button or field of that size, so it takes that control's
 *   height with a mouse and on touch (controlSize.js), and only its width from `className`.
 */
export function Skeleton({ as: Tag = 'div', className, control, ...props }) {
  return (
    <Tag
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-control bg-skeleton',
        control && CONTROL_BLOCK[control],
        className,
      )}
      {...props}
    />
  );
}

/**
 * A paragraph while it loads: a bar for each line it will have, each in a line
 * of the text's own height, so what's under it doesn't move when it comes.
 * Made of spans, so it can stand inside a paragraph.
 * @param {{ widths: string[], bar?: string, className?: string } & React.ComponentProps<'span'>} props
 *   `widths`: a width class for each line (with `sm:hidden` too for one that only phones have);
 *   `className`: the text's own size and leading; `bar`: the bars' height, about the letters', and their colour if not the usual
 */
export function TextSkeleton({ widths, bar = 'h-3.5', className, ...props }) {
  return (
    <span aria-hidden="true" className={cn('block', className)} {...props}>
      {widths.map((width, index) => (
        <span key={index} className={cn('flex h-[1lh] max-w-full items-center', width)}>
          <Skeleton as="span" className={cn('w-full', bar)} />
        </span>
      ))}
    </span>
  );
}

/**
 * A table while it loads: the same Table, with its real column headers and
 * a placeholder in every cell (the phone card layout too), so nothing moves
 * when the rows arrive.
 * @param {{ columns: { key: string, header: string, primary?: boolean }[], rows?: number, caption?: string, captionVisible?: boolean, selectable?: boolean, toolbar?: React.ReactNode }} props
 *   `columns` is the array the loaded table uses; `captionVisible` when the
 *   loaded table shows its caption; `selectable` when it has tick boxes
 *   (Table's `selection`), drawn as blocks; `toolbar` stands in for the bar on
 *   top of it (SelectionBarSkeleton). A primary column marked `avatar` (a
 *   name with its face, PersonCell) gets the face's 28 px circle beside its lines.
 */
export function TableSkeleton({
  columns,
  rows = 5,
  caption = 'Loading',
  captionVisible = false,
  selectable = false,
  toolbar,
}) {
  const placeholders = columns.map((column) => ({
    ...column,
    cell: () =>
      column.primary ? (
        <span className="flex items-center gap-2.5">
          {column.avatar && <Skeleton data-skeleton-avatar="" className="size-7 shrink-0 rounded-full" />}
          <span className="flex flex-col gap-1.5 py-0.5">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-24" />
          </span>
        </span>
      ) : (
        <Skeleton className="h-4 w-20" />
      ),
  }));
  const keys = Array.from({ length: rows }, (_, index) => index);

  return (
    <div data-testid="table-skeleton" aria-hidden="true">
      <Table
        caption={caption}
        captionVisible={captionVisible}
        columns={placeholders}
        selection={selectable ? { placeholder: <Skeleton className="size-5" /> } : undefined}
        rows={keys}
        rowKey={(key) => String(key)}
        toolbar={toolbar}
        scrollStop={false}
      />
    </div>
  );
}

/**
 * A form while it loads: a label over a field for each field, in the form's
 * grid, then the button.
 * @param {{ fields?: number, columns?: 1 | 2, button?: boolean, className?: string }} props
 *   `button={false}` for a part of a form (names side by side, then the rest).
 */
export function FormSkeleton({ fields = 3, columns = 1, button = true, className }) {
  return (
    <div aria-hidden="true" className={cn('flex flex-col gap-5', className)}>
      <div data-skeleton-fields="" className={cn('grid gap-5', columns === 2 && 'sm:grid-cols-2')}>
        {Array.from({ length: fields }, (_, index) => (
          <div key={index} className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton control="md" className="w-full" />
          </div>
        ))}
      </div>
      {button && <Skeleton control="md" className="w-32" data-skeleton-button="" />}
    </div>
  );
}

// Each InfoRow look's icon while it loads: a small icon, or the chip's square beside both lines.
const ROW_ICONS = {
  plain: 'mt-0.5 size-4 shrink-0',
  chip: 'size-8 shrink-0 rounded-inner',
};

/**
 * A card of InfoRows while it loads (a person's Contact card, a message's
 * Summary): the same card and title, anything above the rows (`children`, say
 * a row of badges), then per row InfoRow's icon, term line and value line, at
 * their line heights.
 * @param {{
 *   title?: string,
 *   rows?: number,
 *   icon?: import('react').ComponentType<{ className?: string }>,
 *   variant?: 'plain' | 'chip',
 *   children?: React.ReactNode,
 *   className?: string,
 * }} props
 *   `title`: the card's heading; leave it out for a card with none (one under a SettingsSection's own).
 *   `icon`: the card is a Panel with this round icon by its title, as the loaded one is.
 *   `variant`: the loaded rows' InfoRow look.
 */
export function InfoCardSkeleton({ title, rows = 3, icon, variant = 'plain', className }) {
  const body = (
    <div className="flex flex-col gap-3.5">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} data-skeleton-row="" className="flex gap-3">
          <Skeleton className={ROW_ICONS[variant]} />
          <div className="flex flex-1 flex-col gap-0.5">
            <span className="flex h-4 items-center">
              <Skeleton className="h-3 w-20" />
            </span>
            <span className="flex h-5 items-center">
              <Skeleton className="h-3.5 w-full max-w-48" />
            </span>
          </div>
        </div>
      ))}
    </div>
  );

  // The panel's heading is known, so it shows as itself; the wrapper hides the whole placeholder.
  if (icon) {
    return (
      <div aria-hidden="true" className={className}>
        <Panel icon={icon} title={title}>
          {body}
        </Panel>
      </div>
    );
  }

  return (
    <Card aria-hidden="true" className={className}>
      {title && <Card.Header>{title}</Card.Header>}
      {body}
    </Card>
  );
}

