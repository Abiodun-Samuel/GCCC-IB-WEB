import { CloudOff, TriangleAlert } from 'lucide-react';
import { useRouteError } from 'react-router';
import { Button } from '@/components/ui/Button/Button';
import { StatusScreen } from '@/components/ui/StatusScreen/StatusScreen';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';

/**
 * Shown when a page crashes or its code can't be downloaded. Each route uses
 * it as its error boundary, so the rest of the app stays usable. Offline, it
 * says so rather than blaming the page.
 */
export function RouteError() {
  // Read so React Router treats the error as handled.
  useRouteError();
  const online = useOnlineStatus();

  return (
    <StatusScreen
      icon={online ? TriangleAlert : CloudOff}
      tone={online ? 'danger' : 'warning'}
      title={online ? 'Something went wrong' : 'You’re offline'}
      description={
        online
          ? 'This page couldn’t be shown. Try again, and if it keeps happening, tell your church admin.'
          : 'Check your connection, then try again.'
      }
    >
      <Button onClick={() => window.location.reload()}>Try again</Button>
    </StatusScreen>
  );
}
