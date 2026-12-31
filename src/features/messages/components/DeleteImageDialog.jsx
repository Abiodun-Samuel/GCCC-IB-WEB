import { useState } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { Modal } from '@/components/ui/Modal/Modal';
import { useToast } from '@/components/ui/Toast/Toast';
import { isApiError } from '@/lib/api/errors';
import { errorMessage } from '@/lib/api/errorMessage';
import { useDeleteEmailImage } from '../api/useEmailImages';
import { describeUse } from '../utils/imageUses';

/** Where it's still used, and that it stays until it's taken out of each. */
function StillInUse({ image, uses, isOpen, onOpenChange }) {
  return (
    <Modal title={`“${image.file_name}” is still in use`} isOpen={isOpen} onOpenChange={onOpenChange}>
      <div className="flex flex-col gap-4 text-ui text-ink-muted">
        <p>Take it out of each of these, then delete it:</p>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-ink">
          {uses.map((use) => (
            <li key={`${use.type}-${use.id}`} className="wrap-break-word">
              {describeUse(use)}
            </li>
          ))}
        </ul>
        <div className="flex justify-end">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            OK
          </Button>
        </div>
      </div>
    </Modal>
  );
}

/**
 * Deletes a picture from the library after asking (phase B, spec 17.4). One
 * still in a template or a scheduled message says where instead, including
 * when it came into use after the page loaded (409 image_in_use). Otherwise
 * it reads where the picture is used from the list as it is now, never a
 * copy from when the page first loaded (phase B minors).
 * @param {{ image: { id: string, file_name: string, used_in: { type: 'template' | 'message' | 'event_email' | 'birthday_message', id: string, name: string | null }[] }, isOpen: boolean, onOpenChange: (open: boolean) => void }} props
 */
export function DeleteImageDialog({ image, isOpen, onOpenChange }) {
  const toast = useToast();
  const deleteImage = useDeleteEmailImage();
  const [refusedFor, setRefusedFor] = useState(null);
  const uses = refusedFor ?? image.used_in;

  const close = (open) => {
    if (!open) setRefusedFor(null);
    onOpenChange(open);
  };

  if (uses.length > 0) return <StillInUse image={image} uses={uses} isOpen={isOpen} onOpenChange={close} />;

  const confirm = () =>
    deleteImage.mutateAsync(image.id).then(
      () => toast.success('Picture deleted'),
      (error) => {
        if (isApiError(error) && error.code === 'image_in_use' && Array.isArray(error.details?.uses)) setRefusedFor(error.details.uses);
        else toast.error(errorMessage(error));
        throw error;
      },
    );

  return (
    <ConfirmDialog
      title={`Delete “${image.file_name}”?`}
      message="Emails already sent with it will show an empty space where it was."
      confirmLabel="Delete picture"
      tone="danger"
      onConfirm={confirm}
      isOpen={isOpen}
      onOpenChange={close}
    />
  );
}
