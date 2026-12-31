import { BrandMark } from '@/components/ui/BrandMark/BrandMark';
// The hook alone, not the feature's index, which also carries its pages' parts.
import { useChurchProfile } from '@/features/church/api/useChurchProfile';
import { APP_NAME } from '@/lib/brand/appName';

/**
 * The full-page loading screen, shown on the first visit (the router's
 * hydrate fallback) and in the route guards while the session loads: the
 * church's mark with Nurvimo's soft pulsing glow, over a sliding gradient bar. It fades
 * in after a short delay, so a quick load never flashes it. The mark is the
 * one the page itself will have, or a block until it's known (every page asks
 * for the church's details already), so it doesn't change on the way in.
 */
export function PageLoading() {
  const profile = useChurchProfile();
  const church = profile.data;

  return (
    <div className="grid min-h-dvh place-items-center bg-canvas px-4">
      <div className="flex animate-reveal flex-col items-center gap-6">
        <span className="relative isolate inline-flex">
          <span
            aria-hidden="true"
            className="absolute inset-0 -z-10 animate-brand-pulse rounded-full bg-primary-400/25 blur-2xl"
          />
          <BrandMark name={church?.name ?? APP_NAME} logoUrl={church?.logo_url} loading={profile.isPending} />
        </span>
        <div role="status" className="relative h-1 w-32 overflow-hidden rounded-full bg-skeleton">
          <div
            data-testid="loading-bar"
            className="h-full w-1/3 animate-indeterminate rounded-full bg-linear-to-r from-primary-500 to-primary-400"
          />
          <span className="sr-only">Loading</span>
        </div>
      </div>
    </div>
  );
}
