import { useWatch } from 'react-hook-form';
import { cardTimes, localNow, timingAt } from '../utils/eventTime';
import { EventCard } from './EventCard';

const SHOWN = ['title', 'venue', 'starts_on', 'starts_time', 'ends_on', 'ends_time', 'published'];

/**
 * The event's card as people will see it in the events list, from the form
 * as it's written (phase Q item 6): title, when, where, cover, and whether
 * it's upcoming, on now or past, or a draft.
 * @param {{ control: object, cover: { src: string, srcset?: string, width: number, height: number } | null, timeZone: string }} props
 */
export function EventPreviewCard({ control, cover, timeZone }) {
  const [title, venue, startsOn, startsTime, endsOn, endsTime, published] = useWatch({ control, name: SHOWN });
  const span = { starts_on: startsOn, starts_time: startsTime, ends_on: endsOn, ends_time: endsTime };
  const times = cardTimes(span);
  if (!times) return <p className="text-ui text-ink-muted">Its card shows here once it has a start and an end.</p>;

  const event = {
    ...times,
    title: title.trim() || 'Untitled event',
    venue: venue.trim() || null,
    cover,
    published,
    timing: timingAt(span, localNow(timeZone)),
    registered: false,
  };
  return <EventCard event={event} />;
}

/**
 * The preview beside the form on a wide screen: a region named Preview.
 * @param {{ control: object, cover: object | null, timeZone: string }} props
 */
export function EventPreview(props) {
  return (
    <section aria-label="Preview" className="flex flex-col gap-2">
      <p className="text-caption font-medium text-ink-muted">Preview: how it shows in the events list</p>
      <EventPreviewCard {...props} />
    </section>
  );
}
