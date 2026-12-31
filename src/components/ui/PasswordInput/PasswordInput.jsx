import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { Input } from '../Input/Input';
import { CONTROL_STRIP } from '@/components/ui/controlSize';

/**
 * A password input with a show/hide toggle. Takes Input's props.
 * @param {React.ComponentProps<'input'> & { invalid?: boolean, noun?: string }} props
 *   `noun` is what the toggle shows, when it isn't a password ("key")
 */
export function PasswordInput({ noun = 'password', ...props }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Input {...props} type={visible ? 'text' : 'password'} className="pr-12" />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={`${visible ? 'Hide' : 'Show'} ${noun}`}
        className={`absolute inset-y-0 right-0 grid place-items-center rounded-r-control text-ink-muted hover:text-ink ${CONTROL_STRIP}`}
      >
        {visible ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
      </button>
    </div>
  );
}
