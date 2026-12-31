import { useState } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { FileUpload } from '@/components/ui/FileUpload/FileUpload';
import { useToast } from '@/components/ui/Toast/Toast';
import { isApiError } from '@/lib/api/errors';
import { useRemoveChurchLogo, useUploadChurchLogo } from '../api/useChurchLogo';
import { LOGO_TYPES, logoFileProblem } from '../utils/logoFile';

/** The message to show for a failed upload: the server's reason when it gives one. */
const uploadMessage = (error) => {
  if (isApiError(error)) return error.fieldErrors.logo?.[0] ?? error.message;
  return error instanceof Error ? error.message : 'The logo didn’t upload. Try again.';
};

/**
 * The church's logo: upload (checked here first, then by the API) or remove.
 * Goes in a card headed "Logo", so its own label is for screen readers only.
 * @param {{
 *   church: { name: string, logo_url?: string | null },
 *   onChange: (church: object) => void,
 * }} props `onChange` receives the church as the API returned it, to update
 *   whatever the page shows.
 */
export function ChurchLogoField({ church, onChange }) {
  const toast = useToast();
  const upload = useUploadChurchLogo();
  const remove = useRemoveChurchLogo();
  const [error, setError] = useState(null);
  const [failedFile, setFailedFile] = useState(null);
  const [confirmingRemove, setConfirmingRemove] = useState(false);

  const send = (file) => {
    setError(null);
    setFailedFile(null);
    upload.mutate(file, {
      onSuccess: (saved) => {
        onChange(saved);
        toast.success('Logo saved');
      },
      onError: (failure) => {
        setError(uploadMessage(failure));
        // Only a service failure is worth retrying with the same file.
        if (!isApiError(failure) || failure.status >= 500) setFailedFile(file);
      },
    });
  };

  const choose = (file) => {
    const problem = logoFileProblem(file);
    if (problem) {
      setFailedFile(null);
      setError(problem);
      return;
    }
    send(file);
  };

  return (
    <div className="flex flex-col gap-3">
      <FileUpload
        label="Logo"
        labelVisible={false}
        accept={LOGO_TYPES}
        hint="PNG, JPEG or WebP, up to 2 MB. Shown in the church’s emails and pages."
        previewUrl={church.logo_url}
        previewAlt={`${church.name} logo`}
        onSelect={choose}
        onRemove={() => setConfirmingRemove(true)}
        isUploading={upload.isPending || remove.isPending}
        error={error ?? undefined}
      />
      {failedFile && !upload.isPending && (
        <Button variant="secondary" size="sm" className="self-start" onClick={() => send(failedFile)}>
          Try again
        </Button>
      )}
      <ConfirmDialog
        title="Remove the logo?"
        message="Emails and pages will show the GCCC mark instead."
        confirmLabel="Remove logo"
        tone="danger"
        isOpen={confirmingRemove}
        onOpenChange={setConfirmingRemove}
        onConfirm={async () => {
          try {
            onChange(await remove.mutateAsync());
            toast.success('Logo removed');
          } catch (failure) {
            setError(uploadMessage(failure));
            throw failure;
          }
        }}
      />
    </div>
  );
}
