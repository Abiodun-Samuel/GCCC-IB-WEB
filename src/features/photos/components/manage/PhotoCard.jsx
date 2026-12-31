import { ArrowLeft, ArrowRight, ArrowUpToLine, Eye, EyeOff, GripVertical, Pencil, Trash2 } from 'lucide-react';
import { Button as AriaButton, Checkbox, GridListItem } from 'react-aria-components';
import { Badge } from '@/components/ui/Badge/Badge';
import { TickBox } from '@/components/ui/Checkbox/Checkbox';
import { RowActions } from '@/components/ui/RowActions/RowActions';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { CONTROL_HEIGHT, CONTROL_SQUARE_SM, TOUCH_HEIGHT } from '@/components/ui/controlSize';
import { cn } from '@/lib/cn';
import { photoName } from '../../utils/sections';
import { Photo } from '../Photo';

/** As many a row as fit, by the panel's own width: 1 on a small phone, up to 4 on a computer. */
export const CELL = 'w-full p-2 @xs:w-1/2 @2xl:w-1/3 @4xl:w-1/4';
const CARD = 'flex h-full flex-col overflow-hidden rounded-control border border-line bg-surface';
const FRAME = 'relative aspect-[4/3] w-full overflow-hidden bg-surface-muted';
const WORDS = 'line-clamp-2 min-h-10 text-ui leading-5 wrap-break-word';
const FOOT = cn('mt-auto flex items-center justify-between gap-2', CONTROL_HEIGHT.sm, TOUCH_HEIGHT);

/** The photo's menu. Moving is here too, for anyone who can't drag (WCAG 2.5.7). */
const actionsFor = ({ photo, isFirst, isLast, on }) => [
  { id: 'edit', label: 'Edit', icon: Pencil, onAction: () => on.edit(photo) },
  photo.hidden
    ? { id: 'show', label: 'Show', icon: Eye, onAction: () => on.hide(photo, false) }
    : { id: 'hide', label: 'Hide', icon: EyeOff, onAction: () => on.hide(photo, true) },
  ...(isFirst
    ? []
    : [
        { id: 'start', label: 'Move to the start', icon: ArrowUpToLine, onAction: () => on.move(photo, 'start') },
        { id: 'earlier', label: 'Move earlier', icon: ArrowLeft, onAction: () => on.move(photo, 'earlier') },
      ]),
  ...(isLast ? [] : [{ id: 'later', label: 'Move later', icon: ArrowRight, onAction: () => on.move(photo, 'later') }]),
  { id: 'delete', label: 'Delete', icon: Trash2, tone: 'danger', onAction: () => on.remove(photo) },
];

/**
 * One photo on the dashboard, in the grid (PhotoGrid): a tick box and a
 * handle over it, its words, its album and what it still needs. Pressing it
 * opens it, or ticks it once another is ticked.
 * @param {{
 *   photo: object, index: number, album: string | undefined, isFirst: boolean, isLast: boolean,
 *   on: { edit: Function, hide: Function, move: Function, remove: Function },
 * }} props `album`: its album's name
 */
export function PhotoCard({ photo, index, album, isFirst, isLast, on }) {
  const name = photoName(photo, index);

  return (
    <GridListItem id={photo.id} value={photo} textValue={name} className={cn('group/card cursor-pointer outline-none data-[dragging]:opacity-40', CELL)}>
      <div
        className={cn(
          CARD,
          'transition-shadow group-data-[hovered]/card:shadow-md',
          'group-data-[selected]/card:border-action group-data-[selected]/card:ring-1 group-data-[selected]/card:ring-action',
          'group-data-[focus-visible]/card:ring-2 group-data-[focus-visible]/card:ring-focus',
        )}
      >
        <div className={FRAME}>
          <Photo
            photo={photo}
            alt=""
            sizes="(min-width: 1024px) 18rem, (min-width: 640px) 33vw, 50vw"
            className={cn('absolute inset-0 size-full', photo.hidden && 'opacity-45')}
          />
          <Checkbox slot="selection" className={cn('group absolute top-1 left-1 grid cursor-pointer place-items-center', CONTROL_SQUARE_SM)}>
            <TickBox className="shadow-sm ring-1 ring-on-feature/50" />
          </Checkbox>
          {/* The whole card drags; this shows that it does, and is the keyboard's way to. react-aria lets a pointer
              through the button to the card, so the space around it has the cursor. */}
          <span className={cn('absolute top-1 right-1 grid cursor-grab place-items-center', CONTROL_SQUARE_SM)}>
            <AriaButton
              slot="drag"
              className="grid size-7 place-items-center rounded-inner bg-surface/90 text-ink shadow-sm outline-none data-[focus-visible]:outline-2 data-[focus-visible]:outline-focus"
            >
              <GripVertical className="size-4" aria-hidden="true" />
            </AriaButton>
          </span>
        </div>
        <div className="flex grow flex-col gap-1.5 px-3 pt-2.5 pb-1.5">
          <p className={cn(WORDS, photo.description ? 'text-ink' : 'text-ink-muted')}>{photo.description ?? 'No description yet'}</p>
          <div className={FOOT}>
            <span className="flex min-w-0 flex-wrap gap-1.5 py-1">
              {album && (
                <Badge size="xs" tone="brand" className="max-w-full">
                  <span className="truncate">{album}</span>
                </Badge>
              )}
              {photo.hidden && (
                <Badge size="xs" icon={EyeOff}>
                  Hidden
                </Badge>
              )}
              {!photo.description && (
                <Badge size="xs" tone="warning">
                  Needs a description
                </Badge>
              )}
            </span>
            <span className="-mr-2 shrink-0">
              <RowActions label={`Actions for ${name}`} items={actionsFor({ photo, isFirst, isLast, on })} />
            </span>
          </div>
        </div>
      </div>
    </GridListItem>
  );
}

/** A card's shape while the photos load. */
export function PhotoCardSkeleton() {
  return (
    <div data-card="" className={CELL}>
      <div className={CARD}>
        <Skeleton className={cn(FRAME, 'rounded-none bg-skeleton')} />
        <div className="flex grow flex-col gap-1.5 px-3 pt-2.5 pb-1.5">
          <div className={cn(WORDS, 'flex flex-col gap-2 pt-0.5')}>
            <Skeleton className="h-3.5 w-11/12" />
            <Skeleton className="h-3.5 w-2/3" />
          </div>
          <div className={FOOT}>
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="mr-2 h-2 w-6" />
          </div>
        </div>
      </div>
    </div>
  );
}
