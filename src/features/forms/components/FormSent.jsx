import { CircleCheck } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/Button/Button';

/**
 * After a send: their thanks, what happens next, and the way to send
 * another. Takes the focus, so a screen reader hears it.
 * @param {{ firstName: string, noun: string, next: string, onAnother: () => void }} props
 *   `noun`: what they sent ("prayer request", "message")
 */
export function FormSent({ firstName, noun, next, onAnother }) {
  const heading = useRef(null);
  useEffect(() => heading.current?.focus(), []);

  return (
    <div className="flex flex-col items-start gap-4 rounded-control border border-line bg-surface-muted p-5 sm:p-6">
      <CircleCheck className="size-6 text-success-ink" aria-hidden="true" />
      <p ref={heading} tabIndex={-1} className="text-section font-semibold text-ink outline-none">
        {`Thank you, ${firstName}. Your ${noun} has reached the church.`}
      </p>
      <p className="text-ui text-ink-muted">{next}</p>
      <Button variant="secondary" onClick={onAnother}>
        Send another
      </Button>
    </div>
  );
}
