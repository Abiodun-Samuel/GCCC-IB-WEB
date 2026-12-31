import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar/Avatar';
import { FileUpload } from '@/components/ui/FileUpload/FileUpload';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { isApiError } from '@/lib/api/errors';
import { useAvatar } from '../api/useAccount';

const ACCEPT = ['image/jpeg', 'image/png', 'image/webp'];
/** A phone camera's photo is a few MB; the redraw makes it small before it's sent. */
const MAX_CHOSEN_BYTES = 15 * 1024 * 1024;

/**
 * Your photo on My profile (2C item 19): shown round, with Choose and
 * Remove. The photo is cropped to a square and made small in the browser
 * before it's sent.
 * @param {{ name: string, avatarUrl: string | null }} props
 */
export function AvatarField({ name, avatarUrl }) {
  const toast = useToast();
  const { upload, remove } = useAvatar();
  const [error, setError] = useState(null);
  const failed = (cause) => setError(isApiError(cause) ? (cause.fieldErrors.avatar?.[0] ?? errorMessage(cause)) : errorMessage(cause));

  const choose = (file) => {
    setError(null);
    if (!ACCEPT.includes(file.type)) return setError('Choose a JPEG, PNG or WebP photo.');
    if (file.size > MAX_CHOSEN_BYTES) return setError('Choose a photo smaller than 15 MB.');
    upload.mutate(file, { onSuccess: () => toast.success('Photo saved'), onError: failed });
  };

  return (
    <FileUpload
      label="Photo"
      accept={ACCEPT}
      onSelect={choose}
      previewUrl={avatarUrl ?? undefined}
      preview={<Avatar name={name} src={avatarUrl} size="lg" />}
      onRemove={() => {
        setError(null);
        remove.mutate(undefined, { onSuccess: () => toast.success('Photo removed'), onError: failed });
      }}
      hint="A square crop of it is shown beside your name. JPEG, PNG or WebP."
      error={error ?? undefined}
      isUploading={upload.isPending || remove.isPending}
    />
  );
}
