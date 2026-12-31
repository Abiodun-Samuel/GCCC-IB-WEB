import { useState } from 'react';
import { Button } from '../Button/Button';
import { FormField } from '../FormField/FormField';
import { Input } from '../Input/Input';
import { Modal } from '../Modal/Modal';

/** Web pages and email links only: never javascript:, data: or the like (security.md). */
export const isSafeLink = (url) => /^(https?:\/\/|mailto:)\S+$/i.test(url);

const LINK_ERROR = 'Use a web address that starts with https://, or an email link (mailto:).';

/**
 * Asks for a link's address. Opens with the current link's address when there
 * is one, and then offers to remove it.
 * @param {{ isOpen: boolean, onOpenChange: (open: boolean) => void, currentHref: string | null, onSave: (href: string) => void, onRemove: () => void }} props
 */
export function LinkDialog({ isOpen, onOpenChange, currentHref, onSave, onRemove }) {
  return (
    <Modal title={currentHref ? 'Change the link' : 'Add a link'} isOpen={isOpen} onOpenChange={onOpenChange}>
      {/* Mounted afresh each time it opens, so it starts from the current link. */}
      {isOpen && <LinkForm currentHref={currentHref} onSave={onSave} onRemove={onRemove} />}
    </Modal>
  );
}

function LinkForm({ currentHref, onSave, onRemove }) {
  const [href, setHref] = useState(currentHref ?? '');
  const [error, setError] = useState('');

  const save = (event) => {
    event.preventDefault();
    const url = href.trim();
    if (!isSafeLink(url)) {
      setError(LINK_ERROR);
      return;
    }
    onSave(url);
  };

  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-5">
      <FormField label="Web address" hint="For example https://gcccibadan.org or mailto:hello@church.org" error={error}>
        {(field) => (
          <Input
            id={field.inputId}
            aria-describedby={field.describedBy}
            invalid={field.invalid}
            type="url"
            inputMode="url"
            autoComplete="url"
            value={href}
            onChange={(event) => setHref(event.target.value)}
            // eslint-disable-next-line jsx-a11y/no-autofocus -- the dialog exists only to take this address.
            autoFocus
          />
        )}
      </FormField>
      <div className="flex flex-wrap justify-end gap-3">
        {currentHref && (
          <Button variant="secondary" onClick={onRemove}>
            Remove link
          </Button>
        )}
        <Button type="submit">{currentHref ? 'Save link' : 'Add link'}</Button>
      </div>
    </form>
  );
}
