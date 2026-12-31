import { useState } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { FormField } from '@/components/ui/FormField/FormField';
import { Input } from '@/components/ui/Input/Input';
import { Modal } from '@/components/ui/Modal/Modal';
import { RadioGroup } from '@/components/ui/RadioGroup/RadioGroup';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { isApiError } from '@/lib/api/errors';
import { plural } from '@/lib/format/format';
import { useSaveAlbum, useUpdatePhotos } from '../../api/useManagedPhotos';
import { ALBUM_NAME_MAX } from '../../utils/sections';

const NEW = 'new';
const NONE = 'none';

/**
 * Puts gallery photos in an album, a new one named here, or none. Mount it
 * only while it's open.
 * @param {{ ids: string[], albums: { id: string, name: string }[], onClose: () => void, onDone: () => void }} props
 *   `onDone`: after they're moved, once it's closed
 */
export function AddToAlbumDialog({ ids, albums, onClose, onDone }) {
  const toast = useToast();
  const saveAlbum = useSaveAlbum();
  const update = useUpdatePhotos();
  const [album, setAlbum] = useState(albums.length === 0 ? NEW : null);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState(null);
  const photos = plural(ids.length, 'photo', 'photos');
  const ready = album === NEW ? name.trim() !== '' : album !== null;

  const move = async (event) => {
    event.preventDefault();
    setNameError(null);
    try {
      const added = album === NEW ? await saveAlbum.mutateAsync({ name: name.trim() }) : null;
      // Were the next step to fail, trying again uses the album just made.
      if (added) setAlbum(added.id);
      await update.mutateAsync({ ids, changes: { album_id: added?.id ?? (album === NONE ? null : album) } });
      toast.success(album === NONE ? `${photos} taken out of ${ids.length === 1 ? 'its album' : 'their albums'}` : `${photos} added`);
      onClose();
      onDone();
    } catch (error) {
      const problem = isApiError(error) ? error.fieldErrors.name?.[0] : null;
      if (problem) setNameError(problem);
      else toast.error(errorMessage(error));
    }
  };

  return (
    <Modal title={`Add ${photos} to an album`} isOpen onOpenChange={(open) => !open && onClose()}>
      <form noValidate onSubmit={move} className="flex flex-col gap-5">
        <RadioGroup
          label="Album"
          value={album}
          onChange={setAlbum}
          options={[
            ...albums.map(({ id, name: label }) => ({ value: id, label })),
            { value: NEW, label: 'A new album' },
            { value: NONE, label: 'No album' },
          ]}
        />
        {album === NEW && (
          <FormField label="Its name" hint="Visitors choose albums by name, “Hangout 2026” for example." error={nameError}>
            {(field) => (
              <Input
                id={field.inputId}
                aria-describedby={field.describedBy}
                invalid={field.invalid}
                value={name}
                maxLength={ALBUM_NAME_MAX}
                onChange={(event) => setName(event.target.value)}
              />
            )}
          </FormField>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={!ready} loading={saveAlbum.isPending || update.isPending}>
            Add
          </Button>
        </div>
      </form>
    </Modal>
  );
}
