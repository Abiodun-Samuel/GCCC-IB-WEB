import { useState } from 'react';
import { Button } from '../Button/Button';
import { FormField } from '../FormField/FormField';
import { Input } from '../Input/Input';
import { Modal } from '../Modal/Modal';
import { matchesTyped } from '@/lib/format/typedMatch';

/**
 * Asks before an action. While `onConfirm` runs, the button shows loading;
 * when it finishes the dialog closes. If it throws, the dialog stays open (the
 * caller shows the error).
 * @param {{
 *   title: string,
 *   message: React.ReactNode,
 *   confirmLabel: string,
 *   cancelLabel?: string,
 *   tone?: 'default' | 'danger',
 *   confirmationText?: string,
 *   onConfirm: () => (void | Promise<void>),
 *   isOpen: boolean,
 *   onOpenChange: (open: boolean) => void,
 * }} props `confirmationText`, for actions that are hard to undo, must be typed
 *   before the action button works (e.g. a person's first name); capitals, accents and
 *   the apostrophe's style don't matter.
 */
export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  tone = 'default',
  confirmationText,
  onConfirm,
  isOpen,
  onOpenChange,
}) {
  const [busy, setBusy] = useState(false);
  const [typed, setTyped] = useState('');
  const confirmed = confirmationText === undefined || matchesTyped(typed, confirmationText);

  const close = (open) => {
    if (!open) setTyped('');
    onOpenChange(open);
  };

  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
      close(false);
    } catch {
      // Stays open; the caller reports the error.
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={title} isOpen={isOpen} onOpenChange={(open) => !busy && close(open)} role="alertdialog">
      <div className="text-ui text-ink-muted">{message}</div>
      {confirmationText !== undefined && (
        <div className="mt-5">
          <FormField label={`Type ${confirmationText} to confirm`}>
            {(field) => (
              <Input
                id={field.inputId}
                aria-describedby={field.describedBy}
                autoComplete="off"
                spellCheck={false}
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
              />
            )}
          </FormField>
        </div>
      )}
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={() => close(false)} disabled={busy}>
          {cancelLabel}
        </Button>
        <Button
          variant={tone === 'danger' ? 'danger' : 'primary'}
          onClick={confirm}
          loading={busy}
          disabled={!confirmed}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
