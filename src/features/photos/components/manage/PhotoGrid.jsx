import { DropIndicator, GridList, useDragAndDrop } from 'react-aria-components';
import { SelectionBarSkeleton } from '@/components/ui/SelectionBar/SelectionBar';
import { plural } from '@/lib/format/format';
import { PhotoCard, PhotoCardSkeleton } from './PhotoCard';

const PANEL = '@container overflow-hidden rounded-control border border-line bg-surface';
/** The cards wrap rather than sit in a CSS grid, so the line that shows where they'd drop takes no cell of its own. */
const CARDS = 'flex flex-wrap p-2';

/** A line between two cards, where the ones being moved would go. */
const dropLine = (target) => (
  <DropIndicator target={target} className="relative w-0 data-[drop-target]:before:absolute data-[drop-target]:before:inset-y-2 data-[drop-target]:before:-left-0.5 data-[drop-target]:before:w-1 data-[drop-target]:before:rounded-full data-[drop-target]:before:bg-action" />
);

const dragged = (items) => (
  <div className="rounded-control border border-action bg-surface px-3 py-2 text-ui font-semibold text-ink shadow-lg">
    {items.length === 1 ? items[0]['text/plain'] : plural(items.length, 'photo', 'photos')}
  </div>
);

/**
 * A section's photos as cards, to tick, open, and put in order by dragging or
 * with the keyboard: Enter on a card's handle, the arrows to a place, Enter
 * again (react-aria). Ticked ones move together.
 * @param {{
 *   label: string,
 *   photos: object[],
 *   toolbar: React.ReactNode,
 *   selected: Set<string>,
 *   onSelect: (ids: Set<string>) => void,
 *   onMove: (ids: Set<string>, target: string, place: 'before' | 'after') => void,
 *   albumOf: (photo: object) => string | undefined,
 *   on: { edit: Function, hide: Function, move: Function, remove: Function },
 * }} props `onMove`: some photos were dropped before or after another; `on`: what a card's menu does
 */
export function PhotoGrid({ label, photos, toolbar, selected, onSelect, onMove, albumOf, on }) {
  const { dragAndDropHooks } = useDragAndDrop({
    getItems: (_, items) => items.map((photo) => ({ 'text/plain': photo.description ?? 'A photo' })),
    getAllowedDropOperations: () => ['move'],
    onReorder: ({ keys, target }) => onMove(keys, target.key, target.dropPosition),
    renderDropIndicator: dropLine,
    renderDragPreview: dragged,
  });

  return (
    <div className={PANEL}>
      {toolbar}
      <GridList
        aria-label={label}
        layout="grid"
        selectionMode="multiple"
        selectedKeys={selected}
        onSelectionChange={(keys) => onSelect(keys === 'all' ? new Set(photos.map(({ id }) => id)) : new Set(keys))}
        onAction={(id) => on.edit(photos.find((photo) => photo.id === id))}
        dragAndDropHooks={dragAndDropHooks}
        className={CARDS}
      >
        {photos.map((photo, index) => (
          <PhotoCard
            key={photo.id}
            photo={photo}
            index={index}
            album={albumOf(photo)}
            isFirst={index === 0}
            isLast={index === photos.length - 1}
            on={on}
          />
        ))}
      </GridList>
    </div>
  );
}

/** The grid's shape while the photos load. */
export function PhotoGridSkeleton() {
  return (
    <div data-testid="photos-skeleton" aria-hidden="true" className={PANEL}>
      <SelectionBarSkeleton />
      <div className={CARDS}>
        {Array.from({ length: 8 }, (_, index) => (
          <PhotoCardSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}
