import { MapPin } from 'lucide-react';
import { Link } from 'react-router';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { cn } from '@/lib/cn';
import { dateTile, eventWhen } from '../utils/eventTime';
import { EventBadges } from './EventBadges';
import { EventCover } from './EventCover';

const CARD = 'relative flex flex-col overflow-hidden rounded-control border border-line bg-surface shadow-sm';
const SIZES = '(min-width: 1280px) 25rem, (min-width: 640px) 50vw, 100vw';

/** The start's month and day, as a calendar tile (the words beside it say it in full). */
function DateTile({ event }) {
  const { month, day } = dateTile(event);
  return (
    <span aria-hidden="true" className="flex size-14 shrink-0 flex-col items-center justify-center rounded-control bg-accent-soft text-accent">
      <span className="text-micro font-semibold">{month}</span>
      <span className="text-title leading-none font-bold">{day}</span>
    </span>
  );
}

/**
 * An event as a card (item 13): its picture, a date tile, its title (the
 * whole card opens it), when and where, and its badges.
 * @param {{ event: object, to?: string }} props `to`: the event's page; without
 *   it the card opens nothing (the event form's preview, phase Q)
 */
export function EventCard({ event, to }) {
  const when = eventWhen(event);
  return (
    <article className={cn(CARD, 'transition-shadow duration-200 hover:shadow-md has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-focus')}>
      <EventCover image={event.cover} sizes={SIZES} className="aspect-video w-full" />
      <div className="flex flex-1 gap-4 p-4">
        <DateTile event={event} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 className="text-section font-semibold text-ink">
            {/* The whole card opens the event; its focus shows as the card's ring. */}
            {to ? (
              <Link to={to} className="wrap-break-word outline-none after:absolute after:inset-0">
                {event.title}
              </Link>
            ) : (
              <span className="wrap-break-word">{event.title}</span>
            )}
          </h2>
          <p className="text-caption text-ink-muted">
            {when.day}, {when.time}
          </p>
          {event.venue && (
            <p className="flex items-start gap-1.5 text-caption text-ink-muted">
              <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <span className="min-w-0 wrap-break-word">{event.venue}</span>
            </p>
          )}
          <div className="mt-auto pt-2">
            <EventBadges event={event} />
          </div>
        </div>
      </div>
    </article>
  );
}

/** A card's shape while the list loads: its picture, tile, title, lines and badge. */
export function EventCardSkeleton() {
  return (
    <div aria-hidden="true" className={CARD}>
      <Skeleton className="aspect-video w-full rounded-none" />
      <div className="flex gap-4 p-4">
        <Skeleton className="size-14 shrink-0" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-3 w-2/5" />
          <Skeleton className="mt-2 h-5 w-20" />
        </div>
      </div>
    </div>
  );
}
