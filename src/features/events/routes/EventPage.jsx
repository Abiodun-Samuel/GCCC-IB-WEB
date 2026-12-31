import { CalendarDays, Pencil, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { runsChurch, useSession } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { NotFoundState } from '@/components/ui/NotFoundState/NotFoundState';
import { PageBanner, PageBannerSkeleton } from '@/components/ui/PageBanner/PageBanner';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { isApiError } from '@/lib/api/errors';
import { couldNotLoad } from '@/lib/api/queries';
import { plural } from '@/lib/format/format';
import { useCachedEventCard, useDeleteEvent, useEvent } from '../api/useEvents';
import { EventBadges } from '../components/EventBadges';
import {
  EVENT_FACT_TERMS,
  EventDetails,
  EventDetailsSkeleton,
  eventFacts,
  eventFactTerms,
} from '../components/EventDetails';
import { RegistrationPanel } from '../components/RegistrationPanel';

const BACK = { to: '/dashboard/events', label: 'Events' };
/** The page's column: the banner and each part under it, spaced as on a person's page (design A). */
const PAGE = 'flex flex-col gap-6';

/** Edit, Registrations and Delete while the event loads (an admin's); Registrations only when it takes them. */
const adminActionWidths = (card) => ['w-20', ...(card?.registration.mode === 'off' ? [] : ['w-40']), 'w-24'];
/** Its labels while it loads: where it is in time, then Draft and Registered when they apply. */
const labelCount = (card) => (card ? 1 + Number(!card.published) + Number(Boolean(card.registered)) : 1);

/** An admin's ways to manage the event, in its banner: edit it, see who registered, delete it. */
function AdminActions({ event, onDelete }) {
  return (
    <>
      <Link to={`/dashboard/events/${event.id}/edit`} variant="button" buttonVariant="feature-outline">
        <Pencil className="size-4" aria-hidden="true" />
        Edit
      </Link>
      {(event.registration.mode !== 'off' || (event.registrations_count ?? 0) > 0) && (
        <Link
          to={`/dashboard/events/${event.id}/registrations`}
          variant="button"
          buttonVariant="feature-outline"
        >
          <Users className="size-4" aria-hidden="true" />
          {`Registrations (${event.registrations_count ?? 0})`}
        </Link>
      )}
      <Button variant="feature-outline" onClick={onDelete}>
        <Trash2 className="size-4" aria-hidden="true" />
        Delete
      </Button>
    </>
  );
}

/**
 * One event in the dashboard (items 9 and 13): its banner (design A: its
 * title, where it is in time, the admin's buttons, when and where), then its
 * page, with registration through the signed-in account. Admins edit it, see
 * its registrations and delete it from here.
 */
export function EventPage() {
  const { id } = useParams();
  const { me } = useSession();
  const admin = runsChurch(me);
  const navigate = useNavigate();
  const toast = useToast();
  const event = useEvent(id);
  // Opened from a list, the loading banner already knows the event's title, labels, buttons and facts.
  const card = useCachedEventCard(id);
  const remove = useDeleteEvent(id);
  const [deleting, setDeleting] = useState(false);

  if (event.isPending) {
    return (
      <div className={PAGE}>
        <PageBannerSkeleton
          title={card?.title ?? 'Event'}
          icon={CalendarDays}
          labels={labelCount(card)}
          actions={admin ? adminActionWidths(card) : []}
          facts={card ? eventFactTerms(card) : EVENT_FACT_TERMS}
          back={BACK}
        />
        <EventDetailsSkeleton look="dashboard" cover={card ? Boolean(card.cover) : true} />
      </div>
    );
  }
  if (isApiError(event.error) && event.error.status === 404) {
    return (
      <NotFoundState
        icon={CalendarDays}
        title="This event isn’t here"
        description="It may have been deleted, or not be published yet."
        action={{ to: '/dashboard/events', label: 'All events' }}
      />
    );
  }
  if (couldNotLoad(event)) {
    return (
      <>
        <PageHeader title="Event" icon={CalendarDays} back={BACK} />
        <ErrorState error={event.error} onRetry={() => event.refetch()} />
      </>
    );
  }

  const data = event.data;
  return (
    <div className={PAGE}>
      <PageBanner
        title={data.title}
        icon={CalendarDays}
        labels={<EventBadges event={data} size="md" />}
        actions={admin && <AdminActions event={data} onDelete={() => setDeleting(true)} />}
        facts={eventFacts(data, 'dashboard')}
        back={BACK}
      />
      <EventDetails
        event={data}
        look="dashboard"
        registration={<RegistrationPanel event={data} signedIn countryCode={me.church.country_code} look="dashboard" />}
      />
      <ConfirmDialog
        title={`Delete ${data.title}?`}
        message={
          data.registrations_count
            ? `Its pictures go too, and ${plural(data.registrations_count, 'registration', 'registrations')}. This can’t be undone.`
            : 'Its pictures go too. This can’t be undone.'
        }
        confirmLabel="Delete event"
        tone="danger"
        isOpen={deleting}
        onOpenChange={setDeleting}
        onConfirm={async () => {
          try {
            await remove.mutateAsync();
          } catch (error) {
            toast.error(errorMessage(error));
            throw error;
          }
          toast.success('Event deleted.');
          navigate('/dashboard/events', { replace: true });
        }}
      />
    </div>
  );
}
