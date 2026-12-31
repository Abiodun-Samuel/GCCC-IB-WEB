import { useState } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { FormField } from '@/components/ui/FormField/FormField';
import { Input } from '@/components/ui/Input/Input';
import { Modal } from '@/components/ui/Modal/Modal';
import { errorMessage } from '@/lib/api/errorMessage';
import { isApiError } from '@/lib/api/errors';

const NAME_MAX = 60;
/** The server's message for a name (taken, too long), or a general one. */
const nameError = (error) => (isApiError(error) ? (error.fieldErrors.name?.[0] ?? errorMessage(error)) : errorMessage(error));

/**
 * A unit's name, to add a unit or rename one (the admin's). `onSave(name)`
 * returns the save's promise; the dialog shows its error under the name.
 * Mount it only while it's open.
 * @param {{ title: string, initial?: string, saveLabel: string, pending: boolean, onSave: (name: string) => Promise<unknown>, onClose: () => void }} props
 */
export function UnitNameDialog({ title, initial = '', saveLabel, pending, onSave, onClose }) {
  const [name, setName] = useState(initial);
  const [error, setError] = useState('');

  const submit = (event) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return setError('Name the unit.');
    setError('');
    onSave(trimmed).then(onClose, (cause) => setError(nameError(cause)));
  };

  return (
    <Modal title={title} isOpen onOpenChange={(open) => !open && onClose()}>
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <FormField label="Name" error={error}>
          {(field) => (
            <Input
              id={field.inputId}
              aria-describedby={field.describedBy}
              invalid={field.invalid}
              maxLength={NAME_MAX}
              value={name}
              onChange={(event) => setName(event.target.value)}
              // eslint-disable-next-line jsx-a11y/no-autofocus -- the dialog exists only for this field.
              autoFocus
            />
          )}
        </FormField>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" loading={pending}>
            {saveLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
