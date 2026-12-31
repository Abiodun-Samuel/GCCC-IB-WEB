import { AlignLeft, CalendarDays, Church, Clock3, Headphones, MapPin, PlayCircle, Ticket, Video } from 'lucide-react';
import { buttonClasses } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { InfoRow } from '@/components/ui/InfoRow/InfoRow';
import { Panel } from '@/components/ui/Panel/Panel';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { cn } from '@/lib/cn';
import { eventWhen } from '../utils/eventTime';
import { EventBadges } from './EventBadges';
import { EventCover } from './EventCover';

const paragraphsOf = (text) =>
  text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

/** Watch and Listen, when the event has them: links out, in a new tab. */
function MediaLinks({ videoUrl, audioUrl, title }) {
  if (!videoUrl && !audioUrl) return null;
  return (
    <div role="group" aria-label="Watch or listen" className="flex flex-wrap gap-3">
      {videoUrl && (
        <a href={videoUrl} target="_blank" rel="noopener noreferrer" aria-label={`Watch ${title} (opens in a new tab)`} className={buttonClasses('secondary', 'md')}>
          <PlayCircle className="size-4" aria-hidden="true" />
          Watch
        </a>
      )}
      {audioUrl && (
        <a href={audioUrl} target="_blank" rel="noopener noreferrer" aria-label={`Listen to ${title} (opens in a new tab)`} className={buttonClasses('secondary', 'md')}>
          <Headphones className="size-4" aria-hidden="true" />
          Listen
        </a>
      )}
    </div>
  );
}

/**
 * The service an event is one of (phase O, item 9): its name, "(online)" for
 * an online one, and Join online while the event is on or to come. The link
 * comes only to someone signed in; the public page has none.
 */
function ServiceValue({ service, past, look }) {
  const online = service.mode === 'online';
  return (
    <>
      <span className="block">{online ? `${service.name} (online)` : service.name}</span>
      {online && service.meeting_url && !past && (
        <a
          href={service.meeting_url}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonClasses(look === 'dashboard' ? 'feature-outline' : 'secondary', 'sm'), 'mt-2')}
        >
          <Video className="size-4" aria-hidden="true" />
          Join online{' '}
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      )}
    </>
  );
}

/** The terms of an event's first facts, when nothing else is known before it loads (the dashboard banner's skeleton). */
export const EVENT_FACT_TERMS = Object.freeze([
  { key: 'day', icon: CalendarDays, term: 'Day' },
  { key: 'time', icon: Clock3, term: 'Time' },
  { key: 'where', icon: MapPin, term: 'Where' },
]);
const SERVICE_TERM = Object.freeze({ key: 'service', icon: Church, term: 'Service' });

/**
 * The terms an event's banner will have, from its card (`has_service`, its
 * venue and days): the banner's skeleton when the card is already loaded.
 * @param {{ starts_at: string, ends_at: string, time_zone: string, venue: string | null, has_service: boolean }} card
 */
export function eventFactTerms(card) {
  const [day, time, where] = EVENT_FACT_TERMS;
  return [
    { ...day, term: eventWhen(card).sameDay ? 'Day' : 'Days' },
    time,
    card.venue && where,
    card.has_service && SERVICE_TERM,
  ].filter(Boolean);
}

/**
 * When and where an event is, and the service it is one of: the public page's
 * facts card, the dashboard's banner (design A).
 * @param {object} event
 * @param {'public' | 'dashboard'} look `dashboard`: Join online sits on the dark banner.
 * @returns {{ key: string, icon: import('react').ComponentType, term: string, value: React.ReactNode }[]}
 */
export function eventFacts(event, look = 'public') {
  const when = eventWhen(event);
  const [day, time, where] = EVENT_FACT_TERMS;
  return [
    { ...day, term: when.sameDay ? 'Day' : 'Days', value: when.day },
    { ...time, value: when.time },
    event.venue && { ...where, value: <span className="wrap-break-word">{event.venue}</span> },
    event.service && {
      ...SERVICE_TERM,
      value: <ServiceValue service={event.service} past={event.timing === 'past'} look={look} />,
    },
  ].filter(Boolean);
}

/** Its words, in paragraphs: a card on the public page, a Panel with its round icon on the dashboard. */
function AboutEvent({ description, look }) {
  const words = (
    <div className="flex max-w-prose flex-col gap-3 text-section text-ink wrap-break-word">
      {paragraphsOf(description).map((paragraph, index) => (
        <p key={index} className="whitespace-pre-line">
          {paragraph}
        </p>
      ))}
    </div>
  );
  if (look === 'dashboard') {
    return (
      <Panel icon={AlignLeft} title="About this event">
        {words}
      </Panel>
    );
  }
  return (
    <Card>
      <Card.Header>About this event</Card.Header>
      {words}
    </Card>
  );
}

/**
 * An event's page body (item 9: "an expertly designed details page"): its
 * cover wide across the top, then when and where, its words, Watch and
 * Listen, and its other pictures, with registration beside them from 1024px
 * (under them on phones). The page gives the title. On the dashboard
 * (`look="dashboard"`) the banner above has the facts, so there is no facts
 * card, and About this event is a Panel (design A).
 * @param {{ event: object, registration: React.ReactNode, look?: 'public' | 'dashboard' }} props
 */
export function EventDetails({ event, registration, look = 'public' }) {
  const more = (event.images ?? []).slice(1);

  return (
    <div className="flex flex-col gap-6">
      {event.cover && (
        <EventCover
          image={event.cover}
          priority
          sizes="(min-width: 1280px) 72rem, 100vw"
          className="aspect-video w-full rounded-control sm:aspect-[21/9]"
        />
      )}
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-2">
          {look === 'public' && (
            <Card>
              <dl className="flex flex-col gap-4">
                {eventFacts(event).map((fact) => (
                  <InfoRow key={fact.key} icon={fact.icon} term={fact.term}>
                    {fact.value}
                  </InfoRow>
                ))}
              </dl>
              <div className="mt-4">
                <EventBadges event={event} />
              </div>
            </Card>
          )}
          {event.description && <AboutEvent description={event.description} look={look} />}
          <MediaLinks videoUrl={event.video_url} audioUrl={event.audio_url} title={event.title} />
          {more.length > 0 && (
            <section aria-label="More pictures" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {more.map((image, index) => (
                <a
                  key={image.id}
                  href={image.full ?? image.src}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open picture ${index + 2} full size (opens in a new tab)`}
                  className="block overflow-hidden rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <EventCover image={image} sizes="(min-width: 1024px) 15rem, 50vw" className="aspect-[4/3] w-full transition-transform duration-300 motion-safe:hover:scale-[1.03]" />
                </a>
              ))}
            </section>
          )}
        </div>
        <div className="lg:sticky lg:top-24">{registration}</div>
      </div>
    </div>
  );
}

const WORD_LINES = ['w-full', 'w-full', 'w-2/3'];

/** The words' lines while they load: the public card's, or the dashboard's Panel by its round icon. */
function AboutSkeleton({ look }) {
  const lines = WORD_LINES.map((width, index) => <Skeleton key={index} className={`h-4 ${width}`} />);
  if (look === 'dashboard') {
    return (
      <Panel icon={AlignLeft} title="About this event">
        <div className="flex flex-col gap-3">{lines}</div>
      </Panel>
    );
  }
  return <Card className="flex flex-col gap-3">{lines}</Card>;
}

/** Registration while it loads: the public card's title bar, or the dashboard's Panel by its round icon; then a line and the button. */
function RegistrationSkeleton({ look }) {
  const body = (
    <>
      <Skeleton className="h-4 w-full" />
      <Skeleton control="md" className="w-full" />
    </>
  );
  if (look === 'dashboard') {
    return (
      <Panel icon={Ticket} title="Registration">
        <div className="flex flex-col gap-3">{body}</div>
      </Panel>
    );
  }
  return (
    <Card className="flex flex-col gap-3">
      <Skeleton className="h-5 w-32" />
      {body}
    </Card>
  );
}

/**
 * The page's shape while the event loads: the cover, the facts card (the
 * public page's), the words and the registration panel.
 * @param {{ look?: 'public' | 'dashboard', cover?: boolean }} props `look` as EventDetails';
 *   `cover`: false when the event is known to have none (its card from the list says so).
 */
export function EventDetailsSkeleton({ look = 'public', cover = true }) {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6">
      {cover && <Skeleton data-cover-skeleton="" className="aspect-video w-full sm:aspect-[21/9]" />}
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          {/* The facts card: its three rows (an icon, a term over its value), then the badges. */}
          {look === 'public' && (
            <Card className="flex flex-col gap-4">
              {['w-40', 'w-28', 'w-48'].map((width) => (
                <div key={width} data-fact-skeleton="" className="flex items-start gap-3">
                  <Skeleton className="size-4 shrink-0" />
                  <div className="flex flex-col gap-1.5">
                    <Skeleton className="h-3 w-12" />
                    <Skeleton className={`h-4 ${width}`} />
                  </div>
                </div>
              ))}
              <Skeleton className="h-5 w-20" />
            </Card>
          )}
          <AboutSkeleton look={look} />
        </div>
        <RegistrationSkeleton look={look} />
      </div>
    </div>
  );
}
