import { Copy } from 'lucide-react';
import { useRef } from 'react';
import { Button } from '../Button/Button';
import { FormField } from '../FormField/FormField';
import { Input } from '../Input/Input';
import { useToast } from '../Toast/Toast';

/**
 * Something to take elsewhere (a key, an address): a read-only field, chosen
 * whole when it's focused, with Copy beside it. Without a clipboard (plain
 * http) it chooses the words and says to copy them by hand.
 * @param {{ label: string, value: string, hint?: string }} props `label` also names the button ("Copy Key") and what the toast says
 */
export function CopyField({ label, value, hint }) {
  const toast = useToast();
  const field = useRef(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied`);
    } catch {
      field.current?.focus();
      toast.error('Couldn’t copy it. It’s selected: copy it yourself.');
    }
  };

  return (
    <FormField label={label} hint={hint}>
      {({ inputId, describedBy }) => (
        <div className="flex flex-wrap gap-2">
          <Input
            ref={field}
            id={inputId}
            aria-describedby={describedBy}
            value={value}
            readOnly
            onFocus={(event) => event.target.select()}
            className="min-w-48 flex-1"
          />
          <Button variant="secondary" onClick={copy} aria-label={`Copy ${label}`}>
            <Copy className="size-4" aria-hidden="true" />
            Copy
          </Button>
        </div>
      )}
    </FormField>
  );
}
