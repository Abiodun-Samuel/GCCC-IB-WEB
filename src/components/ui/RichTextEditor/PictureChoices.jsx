import { Radio, RadioGroup } from 'react-aria-components';
import { cn } from '@/lib/cn';
import { Skeleton } from '../Skeleton/Skeleton';

/** The grid both the choices and their placeholders use. */
const GRID = 'grid grid-cols-2 gap-3 sm:grid-cols-3';

/**
 * Pictures to pick one from, as a radio group of thumbnails (arrow keys move
 * the choice), each named by its file name. Presentational: the caller loads
 * the pictures.
 * @param {{
 *   label: string,
 *   pictures: { id: string, url: string, thumbnailUrl: string, name: string, width?: number | null }[],
 *   selected: { url: string } | null,
 *   onSelect: (picture: { url: string, width?: number | null }) => void,
 * }} props `selected` is matched by `url`; `onSelect` receives the picture.
 */
export function PictureChoices({ label, pictures, selected, onSelect }) {
  return (
    <RadioGroup
      aria-label={label}
      value={pictures.find((picture) => picture.url === selected?.url)?.id ?? null}
      onChange={(id) => {
        const picture = pictures.find((choice) => choice.id === id);
        if (picture) onSelect(picture);
      }}
      className={GRID}
    >
      {pictures.map((picture) => (
        <Radio
          key={picture.id}
          value={picture.id}
          className={cn(
            'flex min-w-0 flex-col gap-2 rounded-control border border-line bg-surface p-2 transition-colors hover:border-line-strong',
            'data-[selected]:border-accent data-[selected]:bg-accent-soft data-[focus-visible]:outline-2 data-[focus-visible]:outline-offset-1 data-[focus-visible]:outline-focus',
          )}
        >
          <img src={picture.thumbnailUrl} alt="" width={320} height={200} loading="lazy" className="aspect-8/5 w-full rounded-inner bg-surface-muted object-cover" />
          <span className="truncate text-caption text-ink">{picture.name}</span>
        </Radio>
      ))}
    </RadioGroup>
  );
}

/** PictureChoices while the pictures load: the same grid, with six thumbnails and names. */
export function PictureChoicesSkeleton() {
  return (
    <div className={GRID} data-testid="picture-choices-skeleton">
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="flex flex-col gap-2 rounded-control border border-line p-2">
          <Skeleton className="aspect-8/5 w-full rounded-inner" />
          <Skeleton className="h-3.5 w-3/4" />
        </div>
      ))}
    </div>
  );
}
