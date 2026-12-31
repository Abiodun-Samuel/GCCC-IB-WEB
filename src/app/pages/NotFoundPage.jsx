import { SearchX } from 'lucide-react';
import { Link } from '@/components/ui/Link/Link';
import { StatusCard } from '@/components/ui/StatusScreen/StatusCard';

/** Shown for any address the app doesn't know, in PageLayout's frame (phase Q). */
export function NotFoundPage() {
  return (
    <StatusCard
      icon={SearchX}
      tone="neutral"
      title="Page not found"
      description="That address doesn’t match any page. Check the link, or go back to the start."
    >
      <Link to="/" variant="button">
        Go to the start
      </Link>
    </StatusCard>
  );
}
