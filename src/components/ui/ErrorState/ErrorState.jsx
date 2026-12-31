import { CloudOff, TriangleAlert } from 'lucide-react';
import { useErrorDetails } from '@/hooks/useErrorDetails';
import { Button } from '../Button/Button';

/**
 * Why something couldn't load, with "Try again". Shows the offline message
 * when the device is offline, the API's message when there is one, and the
 * request reference so support can find it.
 * @param {{ error: unknown, onRetry?: () => void }} props
 */
export function ErrorState({ error, onRetry }) {
  const { offline, message, reference } = useErrorDetails(error);
  const Icon = offline ? CloudOff : TriangleAlert;

  return (
    <div className="flex flex-col items-start gap-3 rounded-control border border-line bg-surface p-5">
      <p className="flex items-center gap-2 font-semibold text-ink">
        <Icon className="size-5 text-danger-ink" aria-hidden="true" />
        This couldn’t load
      </p>
      <p className="text-ui text-ink-muted">{message}</p>
      {reference && <p className="text-caption text-ink-muted">Reference: {reference}</p>}
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
