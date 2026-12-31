import { ArrowDown, ArrowUp, Pencil, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { FormField } from '@/components/ui/FormField/FormField';
import { Input } from '@/components/ui/Input/Input';
import { Modal } from '@/components/ui/Modal/Modal';
import { RowActions } from '@/components/ui/RowActions/RowActions';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { isApiError } from '@/lib/api/errors';
import { plural } from '@/lib/format/format';
import { useDeleteAlbum, useOrderAlbums, useSaveAlbum } from '../../api/useManagedPhotos';
import { ALBUM_NAME_MAX } from '../../utils/sections';

/**
 * An album's name in a field, saved with Enter or the button: a new album's,
 * or another name for one.
 * @param {{ label: string, album?: { id: string, name: string }, action: string, onSaved?: () => void, onCancel?: () => void }} props
 */
function NameForm({ label, album, action, onSaved, onCancel }) {
  const save = useSaveAlbum();
  const [name, setName] = useState(album?.name ?? '');
  const [error, setError] = useState(null);
  const input = useRef(null);
  const renames = Boolean(album);

  // Renaming starts with a press on Rename, in a menu that's gone by the next frame: its field is where they're going.
  useEffect(() => {
    if (!renames) return undefined;
    const frame = requestAnimationFrame(() => input.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [renames]);

  const submit = (event) => {
    event.preventDefault();
    if (name.trim() === album?.name) return onCancel?.();
    setError(null);
    return save.mutate(
      { id: album?.id, name: name.trim() },
      {
        onSuccess: () => {
          setName('');
          onSaved?.();
        },
        onError: (problem) => setError((isApiError(problem) && problem.fieldErrors.name?.[0]) || errorMessage(problem)),
      },
    );
  };

  return (
    <form noValidate onSubmit={submit} className="w-full">
      <FormField label={label} error={error}>
        {(field) => (
          <div className="flex flex-wrap gap-2">
            <Input
              id={field.inputId}
              aria-describedby={field.describedBy}
              invalid={field.invalid}
              value={name}
              maxLength={ALBUM_NAME_MAX}
              ref={input}
              onChange={(event) => setName(event.target.value)}
              className="w-auto min-w-0 grow basis-40"
            />
            <Button type="submit" disabled={name.trim() === ''} loading={save.isPending}>
              {action}
            </Button>
            {onCancel && (
              <Button variant="secondary" onClick={onCancel}>
                Cancel
              </Button>
            )}
          </div>
        )}
      </FormField>
    </form>
  );
}

/**
 * The gallery's albums (ADR 0063): add, rename, put in order, delete. The
 * order is the one visitors see on the gallery's page; an album shows there
 * once it has a photo. Mount it only while it's open.
 * @param {{ albums: { id: string, name: string, photos_count: number }[], onClose: () => void }} props
 */
export function AlbumsDialog({ albums, onClose }) {
  const toast = useToast();
  const order = useOrderAlbums();
  const remove = useDeleteAlbum();
  const [renaming, setRenaming] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const failed = (error) => toast.error(errorMessage(error));

  const move = (index, by) => {
    const ids = albums.map(({ id }) => id);
    [ids[index], ids[index + by]] = [ids[index + by], ids[index]];
    order.mutate(ids, { onError: failed });
  };
  const actionsFor = (album, index) => [
    { id: 'rename', label: 'Rename', icon: Pencil, onAction: () => setRenaming(album.id) },
    ...(index > 0 ? [{ id: 'up', label: 'Move up', icon: ArrowUp, onAction: () => move(index, -1) }] : []),
    ...(index < albums.length - 1 ? [{ id: 'down', label: 'Move down', icon: ArrowDown, onAction: () => move(index, 1) }] : []),
    { id: 'delete', label: 'Delete', icon: Trash2, tone: 'danger', onAction: () => setDeleting(album) },
  ];
  const confirmDelete = async () => {
    try {
      await remove.mutateAsync(deleting.id);
      toast.success('Album deleted');
    } catch (error) {
      failed(error);
      throw error;
    }
  };

  return (
    <Modal title="Albums" isOpen onOpenChange={(open) => !open && onClose()}>
      <div className="flex flex-col gap-5">
        <NameForm label="New album" action="Add" />
        {albums.length === 0 ? (
          <p className="text-ui text-ink-muted">No albums yet. Add one, then tick photos in the gallery and choose Add to an album.</p>
        ) : (
          <ul aria-label="Albums" className="flex flex-col divide-y divide-line rounded-control border border-line">
            {albums.map((album, index) => (
              <li key={album.id} data-name={album.name} className="flex min-h-13 items-center justify-between gap-3 px-4 py-1.5">
                {renaming === album.id ? (
                  <div className="w-full py-2">
                    <NameForm
                      label={`New name for ${album.name}`}
                      album={album}
                      action="Save"
                      onSaved={() => setRenaming(null)}
                      onCancel={() => setRenaming(null)}
                    />
                  </div>
                ) : (
                  <>
                    <span className="min-w-0 text-ui wrap-break-word text-ink">
                      <span className="font-medium">{album.name}</span>{' '}
                      <span className="text-ink-muted">{plural(album.photos_count, 'photo', 'photos')}</span>
                    </span>
                    <RowActions label={`Actions for ${album.name}`} items={actionsFor(album, index)} />
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      {deleting && (
        <ConfirmDialog
          title={`Delete the album “${deleting.name}”?`}
          message={deleting.photos_count === 1 ? 'Its photo stays in the gallery.' : 'Its photos stay in the gallery.'}
          confirmLabel="Delete the album"
          tone="danger"
          onConfirm={confirmDelete}
          isOpen
          onOpenChange={(open) => !open && setDeleting(null)}
        />
      )}
    </Modal>
  );
}
