import { ArrowRight, Play } from 'lucide-react';
import { motion as Motion } from 'framer-motion';
import { Link } from 'react-router';
import { buttonClasses } from '@/components/ui/Button/Button';
import { durationWords, formatDuration, SermonThumbnail } from '@/features/sermons';
import { SECTION_SPACING } from '@/features/homepage/utils/constants';
import { formatFullDay } from '@/lib/format/format';
import { EASE_OUT } from '../shared/motion';
import SectionHeader from '../shared/SectionHeader';

const watchPath = (sermon) => `/sermons/${encodeURIComponent(sermon.video_id)}`;

/** A sermon's length on its picture: the clock for the eye, words for screen readers. */
function Length({ seconds, className }) {
  const clock = formatDuration(seconds);
  if (!clock) return null;
  return (
    <span className={`absolute rounded-md bg-black/75 font-semibold text-white tabular-nums ${className}`}>
      <span aria-hidden="true">{clock}</span>
      <span className="sr-only">{`, ${durationWords(seconds)}`}</span>
    </span>
  );
}

/** The newest (or featured) sermon, large: its picture to press, then its title, day, playlist and Watch now. */
function Spotlight({ sermon }) {
  const titleId = `sermon-spotlight-${sermon.video_id}`;
  const length = durationWords(sermon.duration_seconds);
  return (
    <article aria-labelledby={titleId} className="flex flex-col gap-6 lg:col-span-7">
      {/* The picture opens it too, for a mouse or a finger; the keyboard has Watch now. */}
      <Link to={watchPath(sermon)} tabIndex={-1} aria-hidden="true" data-card className="group relative block overflow-hidden rounded-2xl bg-gray-900 shadow-2xl shadow-black/40">
        <SermonThumbnail
          thumbnail={sermon.thumbnail}
          sizes="(min-width: 1024px) 58vw, 100vw"
          className="w-full transition-transform duration-500 motion-safe:group-hover:scale-[1.03]"
        />
        <span className="absolute inset-0 grid place-items-center bg-black/20">
          {/* The disc breathes: a ring swells and fades from it, the play inviting the press. */}
          <span className="relative grid size-16 place-items-center sm:size-20">
            <span className="absolute inset-0 rounded-full bg-white/60 motion-safe:animate-play-ring" />
            <span className="relative grid size-full place-items-center rounded-full bg-white/90 text-[#0778aa] shadow-xl transition-transform duration-300 motion-safe:group-hover:scale-110">
              <Play className="size-8 translate-x-0.5" fill="currentColor" />
            </span>
          </span>
        </span>
        <Length seconds={sermon.duration_seconds} className="right-3 bottom-3 px-2 py-0.5 text-xs" />
      </Link>
      <div className="flex flex-col gap-3">
        <p className="text-sm font-semibold text-[#38b6f0]">{formatFullDay(sermon.preached_at, sermon.time_zone)}</p>
        <h3 id={titleId} className="text-2xl leading-tight font-bold tracking-tight break-words text-white sm:text-3xl">
          {sermon.title}
        </h3>
        {(sermon.group || length) && (
          <p className="text-sm text-white/70">{[sermon.group?.title, length].filter(Boolean).join(', ')}</p>
        )}
        <div className="mt-2 flex flex-wrap gap-3">
          <Link to={watchPath(sermon)} aria-label={`Watch now, ${sermon.title}`} className={buttonClasses('feature', 'lg')}>
            <Play className="size-4" fill="currentColor" aria-hidden="true" />
            Watch now
          </Link>
        </div>
      </div>
    </article>
  );
}

/** The next few, as rows: a small picture, the title and the day. */
function MoreSermons({ sermons }) {
  return (
    <section aria-labelledby="more-sermons" className="lg:col-span-5">
      <h3 id="more-sermons" className="mb-2 text-lg font-bold text-white">
        More sermons
      </h3>
      <ul className="divide-y divide-white/10">
        {sermons.map((sermon, index) => (
          // Each row rises in, one after the other (never sideways: nothing pokes past the screen's edge).
          <Motion.li
            key={sermon.video_id}
            data-row-in=""
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 0.5, delay: index * 0.08, ease: EASE_OUT }}
          >
            <Link
              to={watchPath(sermon)}
              className="group grid grid-cols-[7rem_1fr] items-start gap-4 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38b6f0] sm:grid-cols-[9rem_1fr]"
            >
              {/* The words first, so the link is named by its title; the picture sits left. */}
              <span className="col-start-2 row-start-1 flex min-w-0 flex-col gap-1">
                <span className="text-base font-semibold break-words text-white group-hover:text-[#38b6f0]">{sermon.title}</span>
                <span className="sr-only">, </span>
                <span className="text-sm text-white/65">{formatFullDay(sermon.preached_at, sermon.time_zone)}</span>
              </span>
              <span className="relative col-start-1 row-start-1 block overflow-hidden rounded-lg bg-gray-900">
                <SermonThumbnail thumbnail={sermon.thumbnail} sizes="9rem" className="w-full" />
                <Length seconds={sermon.duration_seconds} className="right-1.5 bottom-1.5 px-1.5 text-[11px]" />
              </span>
            </Link>
          </Motion.li>
        ))}
      </ul>
    </section>
  );
}

/**
 * The homepage's sermons (owner, 2026-12-11, items 8, 10 and 14: "a complete
 * redesign of the sermon section … do not display sermon section if no
 * sermons"): the featured or newest sermon large, the next three as rows, and
 * the way to every sermon. The page leaves it out when there are none.
 * @param {{ sermons: object[] }} props up to 4, featured ones first
 */
export default function LatestSermons({ sermons }) {
  const [first, ...others] = sermons;
  return (
    <section
      id="sermons"
      aria-labelledby="sermons-title"
      // The page pads for the fixed header (theme.css): 64px on phones, so 16px more here.
      className={`relative isolate w-full scroll-mt-4 overflow-clip bg-gray-950 sm:scroll-mt-0 ${SECTION_SPACING}`}
    >
      {/* A slow light behind the screen, like a room before the message starts. */}
      <div aria-hidden="true" // Away from the top and bottom edges, and fading itself out, so it never draws a line between sections.
        className="pointer-events-none absolute top-24 right-[-12rem] -z-10 h-[34rem] w-[34rem] animate-glow-float bg-[radial-gradient(closest-side,rgba(9,152,213,0.16),transparent)] motion-reduce:animate-none" />
      <div className="container mx-auto px-2">
        <SectionHeader
          tone="dark"
          eyebrow="Watch Again"
          titleLead="Latest"
          titleAccent="Sermons"
          titleId="sermons-title"
          subtitle="Messages from our services, ready whenever you are."
          action={
            <Link to="/sermons" className={buttonClasses('feature-outline', 'md')}>
              All sermons
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          }
        />
        <div className="grid items-start gap-12 lg:grid-cols-12">
          <Spotlight sermon={first} />
          {others.length > 0 && <MoreSermons sermons={others} />}
        </div>
      </div>
    </section>
  );
}
