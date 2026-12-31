import { CalendarDays } from 'lucide-react';
import { useOutletContext, useParams } from 'react-router';
import { useSession } from '@/app/session';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { NotFoundState } from '@/components/ui/NotFoundState/NotFoundState';
import { PageBody, PageHero } from '@/components/ui/PageHero/PageHero';
import { usePageTitle } from '@/hooks/usePageTitle';
import { isApiError } from '@/lib/api/errors';
import { couldNotLoad } from '@/lib/api/queries';
import { usePublicEvent } from '../api/useEvents';
import { EventDetails, EventDetailsSkeleton } from '../components/EventDetails';
import { RegistrationPanel } from '../components/RegistrationPanel';

/**
 * An event's public page (item 9: "an expertly designed details page"), in
 * the homepage's frame: what anyone with its link sees, and registering for
 * it, as a visitor or, signed in, from their account.
 */
export function PublicEventPage() {
  const { slug } = useParams();
  const { home } = useOutletContext();
  const session = useSession();
  const signedIn = session.status === 'staff';
  const event = usePublicEvent(slug);
  usePageTitle(event.data?.title ?? 'Event');

  if (event.isPending) {
    return (
      <main id="main">
        <PageHero loading />
        <PageBody>
          <EventDetailsSkeleton />
        </PageBody>
      </main>
    );
  }
  if (isApiError(event.error) && event.error.status === 404) {
    return (
      <main id="main">
        <PageBody>
          <NotFoundState icon={CalendarDays} title="This event isn’t here" description="The link may be wrong, or the event no longer listed." action={{ to: '/', label: 'Go to the homepage' }} />
        </PageBody>
      </main>
    );
  }
  if (couldNotLoad(event)) {
    return (
      <main id="main">
        <PageBody>
          <ErrorState error={event.error} onRetry={() => event.refetch()} />
        </PageBody>
      </main>
    );
  }

  return (
    <main id="main">
      <PageHero title={event.data.title}>
        {signedIn && (
          <Link variant="feature" to={`/dashboard/events/${event.data.id}`} className="text-section">
            Open it in your dashboard
          </Link>
        )}
      </PageHero>
      <PageBody>
        <EventDetails event={event.data} registration={<RegistrationPanel event={event.data} signedIn={signedIn} countryCode={home.church?.country_code ?? null} />} />
      </PageBody>
    </main>
  );
}
