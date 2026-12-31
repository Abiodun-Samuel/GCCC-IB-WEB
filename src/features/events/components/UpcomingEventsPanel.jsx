import { CalendarDays } from 'lucide-react';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { Panel } from '@/components/ui/Panel/Panel';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { couldNotLoad } from '@/lib/api/queries';
import { useEvents } from '../api/useEvents';
import { dateTile, eventWhen } from '../utils/eventTime';
import { EventBadges } from './EventBadges';

const SHOWN = 3;

/** One event as a row: its date tile, title (opening it), when, and badges. */
function EventRow({ event }) {
  const { month, day } = dateTile(event);
  const when = eventWhen(event);
  return (
    <li className="flex gap-3 border-t border-line pt-3 first:border-t-0 first:pt-0">
      <span aria-hidden="true" className="flex size-12 shrink-0 flex-col items-center justify-center rounded-control bg-accent-soft text-accent">
        <span className="text-micro font-semibold">{month}</span>
        <span className="text-section leading-none font-bold">{day}</span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <Link to={`/dashboard/events/${event.id}`} className="font-semibold wrap-break-word">
          {event.title}
        </Link>
        <span className="text-caption text-ink-muted">{`${when.day}, ${when.time}`}</span>
        <EventBadges event={event} />
      </span>
    </li>
  );
}

/**
 * The next few events on every Home (owner, 2026-12-11, item 12: "an
 * intuitive events section in the user dashboard"): what's on and coming up,
 * soonest first, with the way to them all.
 */
export function UpcomingEventsPanel() {
  const events = useEvents({ when: 'current', page: 1 });
  const shown = events.data?.data.slice(0, SHOWN) ?? [];

  return (
    <Panel
      icon={CalendarDays}
      title="Upcoming events"
      aside={
        <Link to="/dashboard/events" className="text-ui">
          All events
        </Link>
      }
    >
      {events.isPending ? (
        <ul aria-hidden="true" className="flex flex-col gap-3">
          {Array.from({ length: SHOWN }, (_, index) => (
            <li key={index} className="flex gap-3">
              <Skeleton className="size-12 shrink-0" />
              <span className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-5 w-20" />
              </span>
            </li>
          ))}
        </ul>
      ) : couldNotLoad(events) ? (
        <ErrorState error={events.error} onRetry={() => events.refetch()} />
      ) : shown.length === 0 ? (
        <p className="text-ui text-ink-muted">Nothing coming up just now. New events show here as soon as they’re published.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((event) => (
            <EventRow key={event.id} event={event} />
          ))}
        </ul>
      )}
    </Panel>
  );
}
