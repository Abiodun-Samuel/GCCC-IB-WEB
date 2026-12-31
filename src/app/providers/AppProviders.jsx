import { QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '@/components/ui/Toast/Toast';
import { useTheme } from '@/hooks/useTheme';
import { SessionProvider } from '@/app/session';
import { ChurchBrand } from '@/features/church/components/ChurchBrand';

/** Keeps the theme in step with the device on every page, signed in or not (System follows the OS). */
function FollowTheme() {
  useTheme();
  return null;
}

/**
 * Everything the app needs above the router.
 * @param {{ queryClient: import('@tanstack/react-query').QueryClient, children: React.ReactNode }} props
 */
export function Providers({ queryClient, children }) {
  return (
    <QueryClientProvider client={queryClient}>
      <FollowTheme />
      <ChurchBrand />
      <SessionProvider>
        <ToastProvider>{children}</ToastProvider>
      </SessionProvider>
    </QueryClientProvider>
  );
}
