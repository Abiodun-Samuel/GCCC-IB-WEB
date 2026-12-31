import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { errorMessage } from '@/lib/api/errorMessage';
import { isApiError, NetworkError } from '@/lib/api/errors';

const OFFLINE = 'You’re offline. Check your connection and try again.';

/**
 * What to say about a failed request: the offline message when the device is
 * offline (whatever the error), else the API's message or a plain fallback,
 * and the request's reference for support when the API gave one.
 * @param {unknown} error
 * @returns {{ offline: boolean, message: string, reference: string | null }}
 */
export function useErrorDetails(error) {
  const online = useOnlineStatus();
  const offline = !online || (error instanceof NetworkError && error.reason === 'offline');

  return {
    offline,
    message: offline ? OFFLINE : errorMessage(error),
    reference: isApiError(error) ? error.requestId : null,
  };
}
