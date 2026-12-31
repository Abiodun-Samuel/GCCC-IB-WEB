import { useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { useEventImages } from '../api/useEvents';
import { pictureError } from '../utils/pictures';
import { PicturesEditor } from './PicturesEditor';

/**
 * A saved event's pictures (owner: "optional images", on Cloudinary): add up
 * to 6, make one the cover (the first), remove one after a check. Each saves
 * at once.
 * @param {{ event: { id: string, title: string, images: object[] } }} props
 */
export function EventImagesEditor({ event }) {
  const { upload, makeCover, remove } = useEventImages(event.id);
  const toast = useToast();
  const fail = (error) => toast.error(errorMessage(error));
  // The picture to remove, once they've said so: removing deletes its file for good.
  const [removing, setRemoving] = useState(null);

  return (
    <>
      <PicturesEditor
        pictures={(event.images ?? []).map((image) => ({ id: image.id, image }))}
        onAdd={(file) => upload.mutate(file, { onSuccess: () => toast.success('Picture added.') })}
        onMakeCover={(id) => makeCover.mutate(id, { onError: fail })}
        onRemove={(id, number) => setRemoving({ id, number })}
        addError={upload.error ? pictureError(upload.error) : undefined}
        isAdding={upload.isPending}
        busy={{ cover: makeCover.isPending ? makeCover.variables : null, remove: remove.isPending ? remove.variables : null }}
      />
      <ConfirmDialog
        title={removing ? `Remove picture ${removing.number}?` : 'Remove the picture?'}
        message="It’s deleted for good, from here and from the picture store."
        confirmLabel="Remove picture"
        tone="danger"
        isOpen={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        onConfirm={async () => {
          try {
            await remove.mutateAsync(removing.id);
          } catch (error) {
            fail(error);
            throw error;
          }
          setRemoving(null);
        }}
      />
    </>
  );
}
