import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { useSession } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { SelectField, SwitchField, TextAreaField } from '@/components/ui/FormControls/FormControls';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { useToast } from '@/components/ui/Toast/Toast';
import { formatDateIn } from '@/lib/format/format';
import { applyServerErrors } from '@/lib/forms/forms';
import { useUpdatePhoto } from '../../api/useManagedPhotos';
import { DESCRIPTION_MAX } from '../../utils/photoFiles';
import { FocusChooser } from './FocusChooser';

/** The choice for no album. */
const NONE = 'none';

const schema = z.object({
  description: z.string().trim().max(DESCRIPTION_MAX, `Use ${DESCRIPTION_MAX} characters or fewer.`),
  focus: z.object({ x: z.number(), y: z.number() }),
  album: z.string(),
  shown: z.boolean(),
});

const valuesOf = (photo) => ({
  description: photo.description ?? '',
  focus: photo.focus,
  album: photo.album_id ?? NONE,
  shown: !photo.hidden,
});

/** Only what changed, as the API takes it. */
function changesOf(photo, { description, focus, album, shown }) {
  const before = valuesOf(photo);
  return {
    ...(description !== before.description && { description: description || null }),
    ...((focus.x !== before.focus.x || focus.y !== before.focus.y) && { focus }),
    ...(album !== before.album && { album_id: album === NONE ? null : album }),
    ...(shown !== before.shown && { hidden: !shown }),
  };
}

/** The server's names for this form's fields. */
const named = (error, setError) =>
  applyServerErrors(error, (field, ...rest) => setError(field === 'album_id' ? 'album' : field, ...rest), ['description', 'album_id']);

/**
 * One of the website's photos (ADR 0063): what it shows in words, the part
 * that stays in view, its album (the gallery's only) and whether it's on the
 * website. Mount it only while it's open.
 * @param {{ photo: object, albums: { id: string, name: string }[], onClose: () => void }} props
 */
export function PhotoDialog({ photo, albums, onClose }) {
  const toast = useToast();
  const { me } = useSession();
  const save = useUpdatePhoto();
  const [formError, setFormError] = useState(null);
  const { control, register, handleSubmit, setError, formState } = useForm({ resolver: zodResolver(schema), defaultValues: valuesOf(photo) });

  const onSubmit = (values) => {
    setFormError(null);
    const changes = changesOf(photo, values);
    if (Object.keys(changes).length === 0) return onClose();
    return save.mutate(
      { id: photo.id, changes },
      {
        onSuccess: () => {
          toast.success('Photo saved');
          onClose();
        },
        onError: (error) => {
          if (!named(error, setError)) setFormError(error);
        },
      },
    );
  };

  return (
    <Modal title="Edit photo" isOpen onOpenChange={(open) => !open && onClose()} className="sm:max-w-4xl">
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <FormError error={formError} />
        <div className="grid gap-6 md:grid-cols-[1.15fr_1fr]">
          <Controller name="focus" control={control} render={({ field }) => <FocusChooser photo={photo} value={field.value} onChange={field.onChange} />} />
          <div className="flex min-w-0 flex-col gap-5">
            <TextAreaField
              label="What it shows"
              rows={3}
              maxLength={DESCRIPTION_MAX}
              hint="Shown under the photo when it’s opened, and read out to people who can’t see it."
              error={formState.errors.description?.message}
              registration={register('description')}
            />
            {photo.section === 'gallery' && (
              <SelectField
                control={control}
                name="album"
                label="Album"
                options={[{ value: NONE, label: 'No album' }, ...albums.map(({ id, name }) => ({ value: id, label: name }))]}
              />
            )}
            <SwitchField control={control} name="shown" label="Show on the website" description="Off keeps it here, where only admins see it." />
            <p className="text-caption text-ink-muted">
              Added{photo.uploaded_by && ` by ${photo.uploaded_by.name}`}, {formatDateIn(photo.created_at, me.church.timezone)}
            </p>
          </div>
        </div>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={save.isPending}>
            Save
          </Button>
        </div>
      </form>
    </Modal>
  );
}
