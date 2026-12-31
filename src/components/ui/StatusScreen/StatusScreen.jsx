import { APP_NAME } from '@/lib/brand/appName';
import { BrandMark } from '../BrandMark/BrandMark';
import { StatusCard } from './StatusCard';

/**
 * A whole-screen message for when no page can show (the account can't load,
 * a page crashed): the church's mark over a StatusCard, centred across and down
 * at every width, as the loading screen is. Inside PageLayout, which has the
 * mark already, use StatusCard alone.
 * @param {React.ComponentProps<typeof StatusCard>} props the card's
 */
export function StatusScreen(props) {
  return (
    <main id="main" className="grid min-h-dvh place-items-center bg-canvas px-4 py-10">
      <div className="flex w-full max-w-md flex-col items-center gap-6">
        <BrandMark name={APP_NAME} />
        <StatusCard {...props} />
      </div>
    </main>
  );
}
