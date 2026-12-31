import { Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button, buttonClasses } from '@/components/ui/Button/Button';
import { SermonLength } from './SermonLength';
import { SermonThumbnail } from './SermonThumbnail';

const BOX = 'relative aspect-video w-full overflow-hidden rounded-control bg-feature';

/** YouTube's privacy-enhanced player (no cookies until it plays), its one allowed frame (owner, 2026-12-11). */
const playerUrl = (videoId) => `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0`;

/**
 * A sermon's player (owner, 2026-12-11: "play on the site"): YouTube's
 * picture with a Play button, and YouTube's privacy-enhanced player only
 * once it's pressed, so nothing loads from YouTube's player before someone
 * asks for it. No YouTube script runs in the app: it's a plain frame, sent
 * the referrer YouTube requires. A video its owner won't let other sites
 * play links to YouTube instead.
 * @param {{ sermon: { video_id: string, title: string, thumbnail: object | null, duration_seconds: number | null, embeddable: boolean, watch_url: string } }} props
 */
export function SermonPlayer({ sermon }) {
  const [playing, setPlaying] = useState(false);
  const frame = useRef(null);

  // The keyboard carries on in the player it asked for.
  useEffect(() => {
    if (playing) frame.current?.focus();
  }, [playing]);

  if (playing) {
    return (
      <div className={BOX}>
        <iframe
          ref={frame}
          src={playerUrl(sermon.video_id)}
          title={sermon.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 size-full border-0"
        />
      </div>
    );
  }

  return (
    <div className={BOX}>
      <SermonThumbnail thumbnail={sermon.thumbnail} sizes="(min-width: 1024px) 60vw, 100vw" priority className="absolute inset-0 size-full" />
      <SermonLength seconds={sermon.duration_seconds} />
      {sermon.embeddable ? (
        <div className="absolute inset-0 grid place-items-center">
          <Button
            variant="feature"
            size="icon"
            onClick={() => setPlaying(true)}
            aria-label={`Play ${sermon.title}`}
            className="size-16 rounded-full shadow-lg pointer-coarse:size-16"
          >
            <Play className="size-7 translate-x-0.5" fill="currentColor" aria-hidden="true" />
          </Button>
        </div>
      ) : (
        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-3 bg-feature/90 p-4 text-on-feature">
          <p className="text-ui">This sermon plays on YouTube.</p>
          <a href={sermon.watch_url} target="_blank" rel="noopener noreferrer" aria-label="Watch on YouTube (opens in a new tab)" className={buttonClasses('feature', 'sm')}>
            Watch on YouTube
          </a>
        </div>
      )}
    </div>
  );
}
