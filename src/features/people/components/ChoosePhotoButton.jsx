import { useId, useState } from 'react';
import { Button as AriaButton, FileTrigger } from 'react-aria-components';
import { buttonClasses } from '@/components/ui/Button/Button';
import { FIELD_ERROR_CLASSES, FieldErrorText } from '@/components/ui/FormField/FieldErrorText';
import { useToast } from '@/components/ui/Toast/Toast';
import { cn } from '@/lib/cn';
import { loadPhoto, photoProblem } from '@/lib/files/squareImage';

const ACCEPT = ['image/jpeg', 'image/png', 'image/webp'];
const NOT_A_PHOTO = 'Choose a JPEG, PNG or WebP photo.';

/**
 * Chooses a photo of a person (phase R): on a phone the picker offers the
 * camera or the gallery. The photo is read the right way up and checked
 * here (one of another type is refused unread); a problem shows under the
 * button and nothing opens. With `icon` it is a round button showing only
 * that icon (on the face in a person's banner, design A), named by `label`;
 * it has no room for words under it, so a problem is said in a notice.
 * @param {{ label: string, onChosen: (bitmap: ImageBitmap) => void, icon?: import('react').ComponentType<{ className?: string }> }} props
 */
export function ChoosePhotoButton({ label, onChosen, icon: Icon }) {
  const errorId = useId();
  const toast = useToast();
  const [error, setError] = useState(null);
  const [reading, setReading] = useState(false);
  const refuse = (problem) => (Icon ? toast.error(problem) : setError(problem));

  const choose = async (file) => {
    setError(null);
    // Some phones hand over a photo with no type: reading it says whether it is one.
    if (file.type && !ACCEPT.includes(file.type)) return refuse(NOT_A_PHOTO);
    setReading(true);
    try {
      const bitmap = await loadPhoto(file);
      const problem = photoProblem(bitmap.width, bitmap.height);
      if (problem) {
        bitmap.close?.();
        return refuse(problem);
      }
      onChosen(bitmap);
    } catch {
      refuse(NOT_A_PHOTO);
    } finally {
      setReading(false);
    }
  };

  return (
    <div className="flex min-w-0 flex-col items-start gap-2">
      {/* Its own box: the file input sits beside the button. */}
      <div>
        <FileTrigger acceptedFileTypes={ACCEPT} onSelect={(files) => files?.[0] && choose(files[0])}>
          <AriaButton
            isDisabled={reading}
            aria-label={Icon ? label : undefined}
            aria-describedby={error ? errorId : undefined}
            className={
              Icon
                ? cn(buttonClasses('secondary', 'icon'), 'rounded-full shadow-sm')
                : buttonClasses('secondary')
            }
          >
            {Icon ? <Icon className="size-4" aria-hidden="true" /> : label}
          </AriaButton>
        </FileTrigger>
      </div>
      {error && (
        // Announced: focus stays on the button after the picker closes.
        <p id={errorId} role="alert" className={FIELD_ERROR_CLASSES}>
          <FieldErrorText>{error}</FieldErrorText>
        </p>
      )}
    </div>
  );
}
