import { useState } from 'react';
import { Alert } from '@/components/ui/Alert/Alert';
import { Button } from '@/components/ui/Button/Button';
import { Checkbox } from '@/components/ui/Checkbox/Checkbox';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { useToast } from '@/components/ui/Toast/Toast';
import { isApiError } from '@/lib/api/errors';
import { photoFiles } from '@/lib/files/squareImage';
import { useSavePersonPhoto } from '../api/usePeople';
import { startFrame } from '../utils/photoFrame';
import { PhotoFrame } from './PhotoFrame';

/** What the API said was wrong with the files or the tick, if it said. */
const fieldMessage = (error) =>
  isApiError(error)
    ? (error.fieldErrors.face ?? error.fieldErrors.photo ?? error.fieldErrors.agreed)?.[0]
    : undefined;

/**
 * Framing the face in a chosen photo and saving it (phase R, ADR 0054), only
 * once they agreed to it: on a wide screen the tick and buttons sit beside
 * the photo, with the zoom. The browser makes the two files from the frame;
 * if saving fails the dialog stays open with the framing and the tick.
 * @param {{ person: { id: string }, bitmap: ImageBitmap, onClose: () => void }} props
 */
export function FramePhotoDialog({ person, bitmap, onClose }) {
  const toast = useToast();
  const save = useSavePersonPhoto(person.id);
  const [frame, setFrame] = useState(() => startFrame(bitmap.width, bitmap.height));
  const [agreed, setAgreed] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState(null);
  const busy = preparing || save.isPending;

  const submit = async (event) => {
    event.preventDefault();
    if (!agreed || busy) return;
    setError(null);
    setPreparing(true);
    let files;
    try {
      files = await photoFiles(bitmap, frame);
    } catch {
      setPreparing(false);
      return setError('The photo couldn’t be prepared. Try again, or choose another.');
    }
    setPreparing(false);
    save.mutate(files, {
      onSuccess: () => {
        toast.success('Photo saved');
        onClose();
      },
      onError: (cause) => setError(fieldMessage(cause) ?? cause),
    });
  };

  return (
    <Modal
      title="Frame the face"
      isOpen
      onOpenChange={(open) => !open && !busy && onClose()}
      className="md:max-w-4xl"
    >
      <form noValidate onSubmit={submit}>
        <PhotoFrame bitmap={bitmap} frame={frame} onChange={setFrame}>
          <Button
            variant="ghost"
            size="sm"
            className="self-start"
            onClick={() => setFrame(startFrame(bitmap.width, bitmap.height))}
            disabled={busy}
          >
            Reset
          </Button>
          <Checkbox isSelected={agreed} onChange={setAgreed} isDisabled={busy}>
            They agreed to this photo
          </Checkbox>
          {typeof error === 'string' ? (
            <Alert variant="error">
              <p>{error}</p>
            </Alert>
          ) : (
            <FormError error={error} />
          )}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end md:mt-auto">
            <Button variant="secondary" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" loading={busy} disabled={!agreed}>
              Save
            </Button>
          </div>
        </PhotoFrame>
      </form>
    </Modal>
  );
}
