import { useEffect, useRef } from 'react';
import { errorMessage } from '@/lib/api/errorMessage';
import { isApiError } from '@/lib/api/errors';
import { Alert } from '../Alert/Alert';

/**
 * A form's error that isn't about one field (a 403, 429, server or network
 * error), announced as an alert. Field errors (422) go on the fields instead.
 * Server errors show their reference so support can find them. It scrolls
 * itself into view when it appears: on a phone it sits above the form, out
 * of sight of the button that was pressed.
 * @param {{ error: unknown, className?: string }} props
 */
export function FormError({ error, className }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!error) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    ref.current?.scrollIntoView?.({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  }, [error]);

  if (!error) return null;

  return (
    <Alert ref={ref} variant="error" className={className}>
      <p>{errorMessage(error)}</p>
      {isApiError(error) && error.status >= 500 && error.requestId && (
        <p className="mt-1 text-ui">Reference: {error.requestId}</p>
      )}
    </Alert>
  );
}
