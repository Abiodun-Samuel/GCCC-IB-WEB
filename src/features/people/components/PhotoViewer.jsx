import { useState } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { Modal } from '@/components/ui/Modal/Modal';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { cn } from '@/lib/cn';
import { firstNameOf, formatDateIn } from '@/lib/format/format';
import { useRemovePersonPhoto } from '../api/usePeople';
import { ChoosePhotoButton } from './ChoosePhotoButton';

/**
 * The whole photo, fitted inside the space with nothing cut off: a box in
 * the photo's own shape, as large as fits (edge to edge on a phone), holds a
 * skeleton until the photo arrives. A day-old link no longer works, so a failure says to reload.
 * @param {{ photo: { full_url: string, width: number, height: number }, name: string }} props
 */
function FittedPhoto({ photo, name }) {
  const [state, setState] = useState('loading');

  return (
    <div className="-mx-6 flex min-h-0 flex-1 items-center justify-center [container-type:size] sm:mx-0">
      <div
        className="relative overflow-hidden sm:rounded-control"
        style={{
          aspectRatio: `${photo.width} / ${photo.height}`,
          width: `min(100cqw, 100cqh * ${photo.width / photo.height})`,
        }}
      >
        {state === 'loading' && <Skeleton data-skeleton-photo="" className="absolute inset-0 rounded-none" />}
        {state === 'failed' ? (
          <p className="absolute inset-0 grid place-items-center bg-surface-muted p-4 text-center text-ui text-ink-muted">
            The photo couldn’t load. Reload the page to try again.
          </p>
        ) : (
          <img
            src={photo.full_url}
            alt={name}
            width={photo.width}
            height={photo.height}
            onLoad={() => setState('loaded')}
            onError={() => setState('failed')}
            className={cn('absolute inset-0 size-full object-contain', state === 'loading' && 'opacity-0')}
          />
        )}
      </div>
    </div>
  );
}

/**
 * The church's photo of a person, large (phase R, ADR 0054): the whole
 * screen on a phone and nearly all of it above that, with who took it and
 * when. Those who may change it get Change and Remove; Remove asks first.
 * @param {{ person: object, timeZone: string, isOpen: boolean, onOpenChange: (open: boolean) => void, onChosen: (bitmap: ImageBitmap) => void }} props
 */
export function PhotoViewer({ person, timeZone, isOpen, onOpenChange, onChosen }) {
  const toast = useToast();
  const remove = useRemovePersonPhoto(person.id);
  const [confirming, setConfirming] = useState(false);
  const { photo } = person;
  const takenOn = formatDateIn(photo.taken_at, timeZone);

  const removePhoto = async () => {
    try {
      await remove.mutateAsync();
    } catch (error) {
      toast.error(errorMessage(error));
      throw error; // keeps the dialog open
    }
    toast.success('Photo removed');
    onOpenChange(false);
  };

  return (
    <>
      <Modal title={person.name} size="full" isOpen={isOpen} onOpenChange={onOpenChange}>
        <FittedPhoto key={photo.full_url} photo={photo} name={person.name} />
        <div className="flex shrink-0 flex-wrap items-start justify-between gap-3 pt-4">
          <p className="py-2 text-ui text-ink-muted">
            {photo.taken_by ? `Taken by ${photo.taken_by.name} on ${takenOn}` : `Taken on ${takenOn}`}
          </p>
          {person.can.photo && (
            <div className="flex flex-wrap items-start gap-3">
              <ChoosePhotoButton label="Change" onChosen={onChosen} />
              <Button variant="ghost" onClick={() => setConfirming(true)}>
                Remove
              </Button>
            </div>
          )}
        </div>
      </Modal>
      <ConfirmDialog
        isOpen={confirming}
        onOpenChange={setConfirming}
        title={`Remove ${firstNameOf(person)}’s photo?`}
        message="It goes from their page and the lists. The timeline keeps a note that it was removed."
        confirmLabel="Remove photo"
        tone="danger"
        onConfirm={removePhoto}
      />
    </>
  );
}
