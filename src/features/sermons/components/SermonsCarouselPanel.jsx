import { ChevronLeft, ChevronRight, MonitorPlay } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { Link } from '@/components/ui/Link/Link';
import { Panel } from '@/components/ui/Panel/Panel';
import { useLatestSermons } from '../api/useSermons';
import { SermonCard, SermonCardSkeleton } from './SermonCard';

const TILE = 'w-60 shrink-0 snap-start sm:w-64';
const SKELETON_TILES = 4;

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

/** Which way a key moves along the row, from the tile with the focus; null for any other key. */
function targetIndex(key, index, count) {
  if (key === 'ArrowRight') return Math.min(index + 1, count - 1);
  if (key === 'ArrowLeft') return Math.max(index - 1, 0);
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  return null;
}

/**
 * The church's newest sermons on every Home (phase M; owner, 2026-12-11:
 * "youtube video carousel (if sermon is available)"): a row of up to eight
 * that scrolls sideways, a card's width at a time with the buttons, or with
 * the arrow keys from a card. Each card opens the sermon's page, where it
 * plays. With no sermons, or none that load, there's no panel at all.
 */
export function SermonsCarouselPanel() {
  const sermons = useLatestSermons();
  const row = useRef(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const measure = useCallback(() => {
    const list = row.current;
    if (!list) return;
    setEdges({ start: list.scrollLeft <= 1, end: list.scrollLeft + list.clientWidth >= list.scrollWidth - 1 });
  }, []);

  useEffect(() => {
    const list = row.current;
    if (!list) return undefined;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [measure, sermons.data]);

  if (sermons.isError && sermons.data === undefined) return null;
  if (sermons.data?.length === 0) return null;

  const scroll = (direction) => {
    const list = row.current;
    list?.scrollBy({ left: direction * list.clientWidth * 0.9, behavior: reducedMotion() ? 'auto' : 'smooth' });
  };

  const onKeyDown = (event) => {
    const links = [...row.current.querySelectorAll('a[href]')];
    const index = links.indexOf(document.activeElement);
    if (index === -1) return;
    const next = targetIndex(event.key, index, links.length);
    if (next === null) return;
    event.preventDefault();
    links[next].focus();
    links[next].closest('li')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
  };

  return (
    <Panel
      icon={MonitorPlay}
      title="Sermons"
      aside={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Link to="/sermons" className="text-ui">
            All sermons
          </Link>
          <span className="hidden gap-1 sm:flex">
            <Button variant="secondary" size="icon" aria-label="Earlier in the row" disabled={edges.start} onClick={() => scroll(-1)}>
              <ChevronLeft className="size-5" aria-hidden="true" />
            </Button>
            <Button variant="secondary" size="icon" aria-label="Later in the row" disabled={edges.end} onClick={() => scroll(1)}>
              <ChevronRight className="size-5" aria-hidden="true" />
            </Button>
          </span>
        </div>
      }
    >
      {sermons.isPending ? (
        <div aria-hidden="true" className="flex gap-4 overflow-hidden">
          {Array.from({ length: SKELETON_TILES }, (_, index) => (
            <div key={index} data-sermon-tile-skeleton="" className={TILE}>
              <SermonCardSkeleton />
            </div>
          ))}
        </div>
      ) : (
        // The row scrolls sideways on purpose; the cards snap to its start.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the keys move between the links inside
        <ul
          ref={row}
          aria-label="Newest sermons"
          data-scrolls=""
          onScroll={measure}
          onKeyDown={onKeyDown}
          className="-mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pt-1 pb-3 [scrollbar-width:thin]"
        >
          {sermons.data.map((sermon) => (
            <li key={sermon.video_id} className={TILE}>
              <SermonCard sermon={sermon} />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
