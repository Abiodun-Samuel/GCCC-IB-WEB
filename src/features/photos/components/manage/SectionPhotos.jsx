import { FolderOpen, Images } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Select } from '@/components/ui/Select/Select';
import { SelectionBar, tickedOnPage } from '@/components/ui/SelectionBar/SelectionBar';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { plural } from '@/lib/format/format';
import { useDeletePhotos, useOrderPhotos, usePhotoAlbums, useUpdatePhoto, useUpdatePhotos } from '../../api/useManagedPhotos';
import { ALL_PHOTOS, showOptions, shownPhotos } from '../../utils/photoFilters';
import { movedBeside, movedToStart } from '../../utils/photoOrder';
import { AddToAlbumDialog } from './AddToAlbumDialog';
import { AlbumsDialog } from './AlbumsDialog';
import { PhotoDialog } from './PhotoDialog';
import { PhotoDropArea } from './PhotoDropArea';
import { PhotoGrid, PhotoGridSkeleton } from './PhotoGrid';
import { UploadStatus } from './UploadStatus';

const NO_ALBUMS = Object.freeze([]);

/**
 * One section of the website's photos: adding to it, and every photo it has,
 * to put in order, open, hide, delete, or (in the gallery) put in an album.
 * @param {{
 *   section: typeof import('../../utils/sections').SECTIONS[number],
 *   photos: object[] | null, limit: number | null, error: unknown, onRetry: () => void,
 *   uploads: ReturnType<typeof import('../../hooks/usePhotoUploads').usePhotoUploads>,
 * }} props `photos`: null while they load; `uploads` is the page's, as they go on while another section is open
 */
export function SectionPhotos({ section, photos, limit, error, onRetry, uploads }) {
  const toast = useToast();
  const isGallery = section.id === 'gallery';
  const albums = usePhotoAlbums({ enabled: isGallery }).data ?? NO_ALBUMS;
  const [show, setShow] = useState(ALL_PHOTOS);
  const [ticked, setTicked] = useState(() => new Set());
  const [dialog, setDialog] = useState(null);
  const order = useOrderPhotos(section.id);
  const update = useUpdatePhoto();
  const updateMany = useUpdatePhotos();
  const deletePhotos = useDeletePhotos();

  const all = photos ?? [];
  const album = albums.find(({ id }) => id === show);
  const shown = shownPhotos(all, show);
  // Only what's in sight counts as ticked: a filter, a delete or another admin may have taken some away.
  const selected = shown.filter(({ id }) => ticked.has(id));
  const selectedIds = selected.map(({ id }) => id);
  const clear = () => setTicked(new Set());
  const close = () => setDialog(null);
  const failed = { onError: (problem) => toast.error(errorMessage(problem)) };

  const saveOrder = (ids) => order.mutate(ids, failed);
  const moveBeside = (moving, target, place) => {
    const ids = all.map(({ id }) => id);
    const moved = movedBeside(ids, moving, target, place);
    if (moved !== ids) saveOrder(moved);
  };
  /** Beside its neighbour among those shown; the start is the section's own, as the homepage takes the first. */
  const move = (photo, where) => {
    if (where === 'start') return saveOrder(movedToStart(all.map(({ id }) => id), [photo.id]));
    const at = shown.findIndex(({ id }) => id === photo.id);
    return where === 'earlier' ? moveBeside([photo.id], shown[at - 1].id, 'before') : moveBeside([photo.id], shown[at + 1].id, 'after');
  };
  const hide = (photo, hidden) =>
    update.mutate({ id: photo.id, changes: { hidden } }, { ...failed, onSuccess: () => toast.success(hidden ? 'Photo hidden' : 'Photo shown') });
  const allHidden = selected.length > 0 && selected.every((photo) => photo.hidden);
  const hideSelected = () =>
    updateMany.mutate(
      { ids: selectedIds, changes: { hidden: !allHidden } },
      {
        ...failed,
        onSuccess: (count) => {
          toast.success(`${plural(count, 'photo', 'photos')} ${allHidden ? 'shown' : 'hidden'}`);
          clear();
        },
      },
    );
  const confirmDelete = async () => {
    try {
      await deletePhotos.mutateAsync(dialog.ids);
      toast.success(`${plural(dialog.ids.length, 'photo', 'photos')} deleted`);
    } catch (problem) {
      failed.onError(problem);
      throw problem;
    }
  };

  const addFiles = (files) => uploads.add(section, files, { albumId: album?.id ?? null, room: photos ? limit - photos.length : Infinity, limit });

  const cardActions = {
    edit: (photo) => setDialog({ kind: 'edit', photo }),
    hide,
    move,
    remove: (photo) => setDialog({ kind: 'delete', ids: [photo.id] }),
  };

  let body;
  if (error) body = <ErrorState error={error} onRetry={onRetry} />;
  else if (!photos) body = <PhotoGridSkeleton />;
  else if (photos.length === 0) body = <EmptyState icon={Images} title={section.empty.title} description={section.empty.words} />;
  else if (shown.length === 0) {
    body = (
      <EmptyState
        icon={Images}
        title="No photos to show"
        description="None of this section’s photos match."
        action={
          <Button variant="secondary" onClick={() => setShow(ALL_PHOTOS)}>
            Show all photos
          </Button>
        }
      />
    );
  } else {
    body = (
      <PhotoGrid
        label={`${section.label} photos`}
        photos={shown}
        selected={new Set(selectedIds)}
        onSelect={setTicked}
        onMove={moveBeside}
        albumOf={(photo) => albums.find(({ id }) => id === photo.album_id)?.name}
        on={cardActions}
        toolbar={
          <SelectionBar
            label="Selected photos"
            allLabel="Select all"
            onPage={tickedOnPage(shown, ({ id }) => ticked.has(id))}
            onSelectPage={(on) => setTicked(new Set(on ? shown.map(({ id }) => id) : []))}
            selected={selected.length > 0 ? plural(selected.length, 'photo', 'photos') : null}
            onClear={clear}
          >
            {isGallery && (
              <Button size="sm" variant="secondary" onClick={() => setDialog({ kind: 'album', ids: selectedIds })}>
                Add to an album
              </Button>
            )}
            <Button size="sm" variant="secondary" onClick={hideSelected} loading={updateMany.isPending}>
              {allHidden ? 'Show' : 'Hide'}
            </Button>
            <Button size="sm" variant="secondary" className="text-danger-ink" onClick={() => setDialog({ kind: 'delete', ids: selectedIds })}>
              Delete
            </Button>
          </SelectionBar>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-ui text-ink-muted">{section.about}</p>
      <PhotoDropArea onFiles={addFiles} note={album && `New photos go into “${album.name}”.`} />
      <UploadStatus uploads={uploads} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Select label="Show" options={showOptions(photos, albums)} value={show} onChange={setShow} isDisabled={!photos} className="w-full sm:w-72" />
        {isGallery && (
          <Button variant="secondary" onClick={() => setDialog({ kind: 'albums' })}>
            <FolderOpen className="size-4" aria-hidden="true" />
            Albums
          </Button>
        )}
      </div>
      {body}
      {dialog?.kind === 'edit' && <PhotoDialog photo={dialog.photo} albums={albums} onClose={close} />}
      {dialog?.kind === 'albums' && <AlbumsDialog albums={albums} onClose={close} />}
      {dialog?.kind === 'album' && <AddToAlbumDialog ids={dialog.ids} albums={albums} onClose={close} onDone={clear} />}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title={dialog.ids.length === 1 ? 'Delete this photo?' : `Delete ${plural(dialog.ids.length, 'photo', 'photos')}?`}
          message={`${dialog.ids.length === 1 ? 'It comes' : 'They come'} off the website at once, and can’t be brought back. To keep ${dialog.ids.length === 1 ? 'it' : 'them'} here only, hide ${dialog.ids.length === 1 ? 'it' : 'them'} instead.`}
          confirmLabel="Delete"
          tone="danger"
          onConfirm={confirmDelete}
          isOpen
          onOpenChange={(open) => !open && close()}
        />
      )}
    </div>
  );
}
