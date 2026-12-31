import { ArrowRight, CalendarDays, Clock3, MapPin } from 'lucide-react';
import { motion as Motion } from 'framer-motion';
import { Link } from 'react-router';
import { buttonClasses } from '@/components/ui/Button/Button';
import { EventCover } from '@/features/events/components/EventCover';
import { dateTile, eventWhen } from '@/features/events/utils/eventTime';
import { SECTION_SPACING } from '@/features/homepage/utils/constants';
import { EASE_OUT } from '../shared/motion';
import SectionHeader from '../shared/SectionHeader';

/** What the spotlight says above its title: on now, or the day it starts. */
const lead = (event) => (event.timing === 'ongoing' ? 'On now' : eventWhen(event).day);

/** The next featured event, large: its picture with the date pinned on it, then its words and ways in. */
function Spotlight({ event }) {
  const { month, day } = dateTile(event);
  const when = eventWhen(event);
  const open = event.registration.state === 'open' || event.registration.state === 'members';
  const to = `/events/${event.slug}`;

  return (
    <article aria-labelledby={`spotlight-${event.id}`} className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
      <div className="relative lg:col-span-7">
        {/* The picture drifts slowly closer while it's in view; the date drops onto it. */}
        <div className="overflow-hidden rounded-2xl shadow-xl shadow-black/10">
          <Motion.div
            data-slow-zoom=""
            initial={{ scale: 1 }}
            whileInView={{ scale: 1.06 }}
            viewport={{ amount: 0.4 }}
            transition={{ duration: 12, ease: 'linear' }}
          >
            <EventCover image={event.cover} sizes="(min-width: 1024px) 58vw, 100vw" className="aspect-[16/10] w-full" />
          </Motion.div>
        </div>
        <Motion.span
          aria-hidden="true"
          className="absolute -bottom-5 left-5 flex size-20 flex-col items-center justify-center rounded-2xl bg-white text-[#0778aa] shadow-lg dark:bg-gray-900 dark:text-[#38b6f0]"
          initial={{ opacity: 0, y: -16, rotate: -8 }}
          whileInView={{ opacity: 1, y: 0, rotate: 0 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.2 }}
        >
          <span className="text-xs font-bold">{month}</span>
          <span className="text-3xl leading-none font-extrabold">{day}</span>
        </Motion.span>
      </div>
      <div className="flex flex-col gap-4 pt-4 lg:col-span-5 lg:pt-0">
        <p className="text-sm font-semibold text-[#0778aa] dark:text-[#38b6f0]">{lead(event)}</p>
        <h3 id={`spotlight-${event.id}`} className="text-3xl leading-tight font-bold tracking-tight break-words text-gray-900 sm:text-4xl dark:text-white">
          {event.title}
        </h3>
        <ul className="flex flex-col gap-2 text-sm text-gray-600 dark:text-gray-300">
          {!when.sameDay && (
            <li className="flex items-start gap-2">
              <CalendarDays className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {when.day}
            </li>
          )}
          <li className="flex items-start gap-2">
            <Clock3 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {when.time}
          </li>
          {event.venue && (
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-words">{event.venue}</span>
            </li>
          )}
        </ul>
        {event.excerpt && <p className="max-w-prose text-base leading-relaxed text-gray-600 dark:text-gray-300">{event.excerpt}</p>}
        <div className="mt-2 flex flex-wrap gap-3">
          <Link to={to} className={buttonClasses(open ? 'primary' : 'secondary', 'lg')} aria-label={`${open ? 'Register for' : 'See the details of'} ${event.title}`}>
            {open ? 'Register' : 'See the details'}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          {open && (
            <Link to={to} className={buttonClasses('secondary', 'lg')} aria-label={`See the details of ${event.title}`}>
              See the details
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

/** The other featured events, as a quiet list of rows: day, title, time and place. */
function AlsoComingUp({ events }) {
  return (
    <section aria-labelledby="also-coming-up" className="mt-16 border-t border-gray-200 pt-8 dark:border-gray-800">
      <h3 id="also-coming-up" className="mb-4 text-lg font-bold text-gray-900 dark:text-white">
        Also coming up
      </h3>
      <ul className="divide-y divide-gray-200 dark:divide-gray-800">
        {events.map((event, index) => {
          const when = eventWhen(event);
          return (
            // Each row rises in, one after the other (never sideways: nothing pokes past the screen's edge).
            <Motion.li
              key={event.id}
              data-row-in=""
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.5 }}
              transition={{ duration: 0.5, delay: index * 0.08, ease: EASE_OUT }}
            >
              <Link
                to={`/events/${event.slug}`}
                className="group flex flex-wrap items-baseline gap-x-6 gap-y-1 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0998d5] sm:flex-nowrap"
              >
                <span className="w-40 shrink-0 text-sm font-semibold text-[#0778aa] dark:text-[#38b6f0]">{event.timing === 'ongoing' ? 'On now' : when.day}</span>
                <span className="min-w-0 flex-1 basis-full text-base font-semibold break-words sm:basis-0 text-gray-900 group-hover:text-[#0778aa] dark:text-white dark:group-hover:text-[#38b6f0]">
                  {event.title}
                </span>
                <span className="text-sm text-gray-600 dark:text-gray-300">
                  {when.time}
                  {event.venue ? `, ${event.venue}` : ''}
                </span>
              </Link>
            </Motion.li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * The homepage's events (owner, 2026-12-11, items 10 and 14: "only featured
 * events on the homepage, not as cards; hide the events section when
 * empty"): the next featured event in a spotlight, the others as rows. The
 * page leaves it out when there are none.
 * @param {{ events: object[] }} props the featured events not yet over, soonest first
 */
export default function FeaturedEvents({ events }) {
  const [first, ...others] = events;
  return (
    <section
      id="events"
      aria-labelledby="events-title"
      // The page pads for the fixed header (theme.css): 64px on phones, so 16px more here.
      className={`relative isolate w-full scroll-mt-4 overflow-clip bg-gray-50 sm:scroll-mt-0 dark:bg-gray-900/60 ${SECTION_SPACING}`}
    >
      <div aria-hidden="true" // Away from the top and bottom edges, and fading itself out, so it never draws a line between sections.
        className="pointer-events-none absolute top-1/2 -left-48 -z-10 h-[30rem] w-[30rem] -translate-y-1/2 animate-glow-float bg-[radial-gradient(closest-side,rgba(9,152,213,0.10),transparent)] [animation-delay:-6s] motion-reduce:animate-none" />
      <div className="container mx-auto px-2">
        <SectionHeader
          tone="light"
          eyebrow="What’s On"
          titleLead="Coming"
          titleAccent="Up"
          titleId="events-title"
          subtitle="Gatherings, services and moments to share. Come as you are, and bring someone along."
        />
        <Spotlight event={first} />
        {others.length > 0 && <AlsoComingUp events={others} />}
      </div>
    </section>
  );
}
