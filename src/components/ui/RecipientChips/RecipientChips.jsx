import { MailX, X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { plural } from '@/lib/format/format';
import { TOUCH_WIDTH } from '@/components/ui/controlSize';

/**
 * People chosen for something, each removable: who a message goes to (2D),
 * or who gets a notice (round C2). Someone the list knows has no email
 * address says so. Taking someone off moves the keyboard to the next
 * person's remove button, or the one before.
 * @param {{ label?: string, recipients: { id: string, name: string, detail?: string, problem?: string, has_email?: boolean }[], onRemove: (id: string) => void }} props
 *   `label` names the list (shown above it); "To" by default. `detail` is said beside the name (whose an address is);
 *   `problem` is why they won't get it.
 */
export function RecipientChips({ label = 'To', recipients, onRemove }) {
  const labelId = useId();
  const buttons = useRef(new Map());
  const focusNext = useRef(null);

  // After a removal re-renders the list, the button that took the place gets focus.
  useEffect(() => {
    if (focusNext.current === null) return;
    buttons.current.get(focusNext.current)?.focus();
    focusNext.current = null;
  });

  const remove = (index) => {
    focusNext.current = (recipients[index + 1] ?? recipients[index - 1])?.id ?? null;
    onRemove(recipients[index].id);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <span id={labelId} className="text-ui font-medium text-ink">
          {label}
        </span>
        <span className="text-caption text-ink-muted">{plural(recipients.length, 'person', 'people')}</span>
      </div>
      <ul aria-labelledby={labelId} className="flex max-h-40 flex-wrap gap-2 overflow-y-auto">
        {recipients.map(({ problem, ...person }, index) => (
          <li
            key={person.id}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-line bg-surface-muted pr-1 pl-3 text-ui text-ink"
          >
            <span className="min-w-0 font-medium wrap-anywhere">{person.name}</span>
            {person.detail && <span className="min-w-0 text-caption wrap-anywhere text-ink-muted">{person.detail}</span>}
            {(problem || person.has_email === false) && (
              <span className="inline-flex items-center gap-1 text-caption text-warning-ink">
                <MailX className="size-3.5 shrink-0" aria-hidden="true" />
                {problem ?? 'No email address'}
              </span>
            )}
            <Button
              variant="ghost"
              size="xs"
              ref={(element) => {
                if (element) buttons.current.set(person.id, element);
                else buttons.current.delete(person.id);
              }}
              onClick={() => remove(index)}
              aria-label={`Remove ${person.name}`}
              className={`min-w-7.5 rounded-full px-0 text-ink-muted ${TOUCH_WIDTH}`}
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
