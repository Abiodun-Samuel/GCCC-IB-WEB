import { useId } from 'react';
import { Button as AriaButton, FileTrigger } from 'react-aria-components';
import { cn } from '@/lib/cn';
import { Button, buttonClasses } from '../Button/Button';
import { FIELD_ERROR_CLASSES, FieldErrorText } from '../FormField/FieldErrorText';

/**
 * Choosing a file to upload: a labelled group with the current image or the
 * chosen file's name (if any), a button that opens the file picker, and
 * Remove. Presentational: the caller checks and uploads the file it's given.
 * @param {{
 *   label: string,
 *   labelVisible?: boolean,
 *   kind?: 'image' | 'file',
 *   accept: string[],
 *   onSelect: (file: File) => void,
 *   hint?: string,
 *   error?: string,
 *   previewUrl?: string | null,
 *   previewAlt?: string,
 *   fileName?: string,
 *   onRemove?: () => void,
 *   isUploading?: boolean,
 *   className?: string,
 * }} props `kind` words the button ("Choose image" or "Choose file"); an
 *   image shows `previewUrl`, a file shows `fileName`. `accept` lists MIME
 *   types for the picker (the caller still checks the file); `onRemove` shows
 *   Remove while there's a `previewUrl`; `labelVisible={false}` keeps the
 *   label for screen readers only, for a card whose header already says it.
 *   `preview` replaces the image box shown for `previewUrl` (a round photo, say).
 */
export function FileUpload({ label, labelVisible = true, kind = 'image', accept, onSelect, hint, error, previewUrl, previewAlt = '', preview, fileName, onRemove, isUploading = false, className }) {
  const id = useId();
  const labelId = `${id}-label`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;

  const chosen = kind === 'file' ? Boolean(fileName) : Boolean(previewUrl);
  let chooseLabel = `Choose ${kind}`;
  if (isUploading) chooseLabel = 'Uploading…';
  else if (chosen) chooseLabel = `Choose another ${kind}`;

  return (
    <div role="group" aria-labelledby={labelId} aria-describedby={describedBy} className={cn('flex flex-col gap-3', className)}>
      <p id={labelId} className={labelVisible ? 'text-ui font-medium text-ink' : 'sr-only'}>
        {label}
      </p>
      {kind === 'file' && fileName && <p className="text-ui break-all text-ink">{fileName}</p>}
      {kind === 'image' && previewUrl && preview}
      {kind === 'image' && previewUrl && !preview && (
        <div className="inline-flex self-start rounded-control border border-line bg-surface p-2">
          <img src={previewUrl} alt={previewAlt} height={64} className="h-16 w-auto max-w-56 object-contain" />
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <FileTrigger
          acceptedFileTypes={accept}
          onSelect={(files) => {
            const file = files?.[0];
            if (file) onSelect(file);
          }}
        >
          <AriaButton isDisabled={isUploading} className={buttonClasses('secondary')}>
            {chooseLabel}
          </AriaButton>
        </FileTrigger>
        {previewUrl && onRemove && (
          <Button variant="ghost" onClick={onRemove} disabled={isUploading}>
            Remove
          </Button>
        )}
      </div>
      {hint && (
        <p id={hintId} className="text-caption text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        // Shown after a choice or a failed upload while focus stays on the button, so it is announced.
        <p id={errorId} role="alert" className={FIELD_ERROR_CLASSES}>
          <FieldErrorText>{error}</FieldErrorText>
        </p>
      )}
    </div>
  );
}
