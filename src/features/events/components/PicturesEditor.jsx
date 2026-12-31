import { ImagePlus, Star, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { FileUpload } from '@/components/ui/FileUpload/FileUpload';
import { PICTURE_TYPES } from '@/lib/files/pictures';
import { MAX_PICTURES } from '../utils/pictures';
import { EventCover } from './EventCover';

/**
 * An event's pictures as a grid, the first marked as the cover, each with
 * Make cover and Remove, and a way to add more up to six. Whoever uses it
 * keeps the pictures: on the server once the event is saved, on the device
 * before (phase Q item 6).
 * @param {{
 *   pictures: { id: string, image: { src: string, srcset?: string, width: number, height: number } }[],
 *   onAdd: (file: File) => void,
 *   onMakeCover: (id: string) => void,
 *   onRemove: (id: string, number: number) => void,
 *   addError?: string,
 *   isAdding?: boolean,
 *   busy?: { cover?: string | null, remove?: string | null },
 * }} props `busy`: the picture a change is under way for
 */
export function PicturesEditor({ pictures, onAdd, onMakeCover, onRemove, addError, isAdding = false, busy = {} }) {
  return (
    <div className="flex flex-col gap-4">
      {pictures.length > 0 && (
        <ul aria-label="The event’s pictures" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {pictures.map(({ id, image }, index) => (
            <li key={id} className="flex flex-col gap-2">
              <div className="relative overflow-hidden rounded-control">
                <EventCover image={image} sizes="(min-width: 640px) 15rem, 50vw" className="aspect-[4/3] w-full" />
                {index === 0 && (
                  <span className="absolute top-2 left-2">
                    <Badge tone="brand" icon={Star}>
                      Cover
                    </Badge>
                  </span>
                )}
              </div>
              <div role="group" aria-label={`Picture ${index + 1}`} className="flex flex-wrap gap-2">
                {index > 0 && (
                  <Button size="sm" variant="ghost" loading={busy.cover === id} onClick={() => onMakeCover(id)}>
                    <Star className="size-4" aria-hidden="true" />
                    Make cover
                  </Button>
                )}
                <Button size="sm" variant="ghost" loading={busy.remove === id} onClick={() => onRemove(id, index + 1)} aria-label={`Remove picture ${index + 1}`}>
                  <Trash2 className="size-4" aria-hidden="true" />
                  Remove
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {pictures.length < MAX_PICTURES ? (
        <FileUpload
          label="Add a picture"
          accept={PICTURE_TYPES.join(',')}
          hint={`JPEG, PNG or WebP, up to 5 MB. ${MAX_PICTURES - pictures.length} more at most; the first is the cover.`}
          error={addError}
          isUploading={isAdding}
          onSelect={onAdd}
        />
      ) : (
        <p className="flex items-center gap-2 text-ui text-ink-muted">
          <ImagePlus className="size-4" aria-hidden="true" />
          The event has 6 pictures, the most it takes. Remove one to add another.
        </p>
      )}
    </div>
  );
}
