import { ExternalLink, MonitorPlay } from 'lucide-react';
import { useId, useState } from 'react';
import { useParams } from 'react-router';
import { Button, buttonClasses } from '@/components/ui/Button/Button';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { NotFoundState } from '@/components/ui/NotFoundState/NotFoundState';
import { PageBody, PageHero } from '@/components/ui/PageHero/PageHero';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { usePageTitle } from '@/hooks/usePageTitle';
import { isApiError } from '@/lib/api/errors';
import { couldNotLoad } from '@/lib/api/queries';
import { formatFullDay } from '@/lib/format/format';
import { usePublicSermon } from '../api/useSermons';
import { SermonPlayer } from '../components/SermonPlayer';
import { SermonRow, SermonRowSkeleton } from '../components/SermonRow';
import { dayLabel } from '../utils/sermonDays';
import { formatDuration } from '../utils/sermonTime';

const LAYOUT = 'grid gap-10 lg:grid-cols-3';
const BACK = { to: '/sermons', label: 'Sermons' };

/** Longer than this, the words fold, with "Show more". */
const FOLD_AFTER = { paragraphs: 3, characters: 420 };

/**
 * YouTube's description as plain paragraphs (never HTML), folded when long.
 * @param {{ text: string }} props
 */
function Description({ text }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const paragraphs = text.split(/\n\s*\n/).filter((paragraph) => paragraph.trim() !== '');
  const folds = paragraphs.length > FOLD_AFTER.paragraphs || text.length > FOLD_AFTER.characters;
  return (
    <div className="flex flex-col items-start gap-2">
      <div id={id} className={folds && !open ? 'max-h-40 overflow-hidden' : undefined}>
        {paragraphs.map((paragraph, index) => (
          <p key={index} className="mb-3 max-w-prose text-ui whitespace-pre-line wrap-break-word text-ink last:mb-0">
            {paragraph.trim()}
          </p>
        ))}
      </div>
      {folds && (
        <Button variant="ghost" size="sm" aria-expanded={open} aria-controls={id} onClick={() => setOpen((value) => !value)}>
          {open ? 'Show less' : 'Show more'}
        </Button>
      )}
    </div>
  );
}

/** @param {{ sermon: object }} props */
function More({ sermon }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col gap-4">
      <h2 id={headingId} className="text-section font-semibold wrap-break-word text-ink">
        {sermon.group ? `More from ${sermon.group.title}` : 'More sermons'}
      </h2>
      {sermon.more.length === 0 ? (
        <p className="text-ui text-ink-muted">No other sermons yet.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {sermon.more.map((other) => (
            <li key={other.video_id}>
              <SermonRow sermon={other} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * When it was preached, how long it is, and its day group (phase S) and
 * playlist, each named, since a playlist may share a day group's name.
 * @param {{ sermon: object }} props
 */
function Facts({ sermon }) {
  const length = formatDuration(sermon.duration_seconds);
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-section text-on-feature-muted">
      <span>{formatFullDay(sermon.preached_at, sermon.time_zone)}</span>
      {length && (
        <span>
          <span className="sr-only">Length </span>
          <span>{length}</span>
        </span>
      )}
      {dayLabel(sermon.day) && (
        <span>
          <span className="sr-only">Day: </span>
          <Link variant="feature" to={`/sermons?day=${encodeURIComponent(sermon.day)}`}>
            {dayLabel(sermon.day)}
          </Link>
        </span>
      )}
      {sermon.group && (
        <span>
          <span className="sr-only">Playlist: </span>
          <Link variant="feature" to={`/sermons?group=${encodeURIComponent(sermon.group.id)}`}>
            {sermon.group.title}
          </Link>
        </span>
      )}
    </p>
  );
}

/** The page's shape under its hero while the sermon loads: the player, its words, the YouTube button, and four rows beside. */
function SermonPageSkeleton() {
  return (
    <div className={LAYOUT}>
      <div className="flex flex-col gap-5 lg:col-span-2">
        <Skeleton data-player-skeleton className="aspect-video w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-11/12" />
        <Skeleton data-watch-skeleton control="md" className="w-48" />
      </div>
      <div aria-hidden="true" className="flex flex-col gap-4">
        <Skeleton className="h-6 w-48" />
        {Array.from({ length: 4 }, (_, index) => (
          <SermonRowSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}

/**
 * A sermon's page (phase K), in the homepage's frame: its title, day, length,
 * day group (phase S) and playlist in the hero, then its player, its words, a
 * link to YouTube, and more from its playlist beside it.
 */
export function SermonPage() {
  const { videoId } = useParams();
  const sermon = usePublicSermon(videoId);
  usePageTitle(sermon.data?.title ?? 'Sermon');

  if (sermon.isPending) {
    return (
      <main id="main">
        <PageHero loading back={BACK}>
          <Skeleton data-sermon-facts-skeleton className="h-5.5 w-64 max-w-full bg-on-feature/10" />
        </PageHero>
        <PageBody>
          <SermonPageSkeleton />
        </PageBody>
      </main>
    );
  }
  if (isApiError(sermon.error) && sermon.error.status === 404) {
    return (
      <main id="main">
        <PageBody>
          <NotFoundState
            icon={MonitorPlay}
            title="This sermon isn’t here"
            description="The link may be wrong, or the sermon is no longer shown."
            action={{ to: '/sermons', label: 'See all sermons' }}
          />
        </PageBody>
      </main>
    );
  }
  if (couldNotLoad(sermon)) {
    return (
      <main id="main">
        <PageBody>
          <ErrorState error={sermon.error} onRetry={() => sermon.refetch()} />
        </PageBody>
      </main>
    );
  }

  const data = sermon.data;
  return (
    <main id="main">
      <PageHero title={data.title} back={BACK}>
        <Facts sermon={data} />
      </PageHero>
      <PageBody className={LAYOUT}>
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-2">
          {/* Each sermon its own player and words: one already loaded never inherits the last one's Play. */}
          <SermonPlayer key={`player-${data.video_id}`} sermon={data} />
          {data.description && <Description key={`words-${data.video_id}`} text={data.description} />}
          <div>
            <a href={data.watch_url} target="_blank" rel="noopener noreferrer" aria-label="Watch on YouTube (opens in a new tab)" className={buttonClasses('secondary', 'md')}>
              <ExternalLink className="size-4" aria-hidden="true" />
              Watch on YouTube
            </a>
          </div>
        </div>
        <More sermon={data} />
      </PageBody>
    </main>
  );
}
