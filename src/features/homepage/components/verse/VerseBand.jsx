import { memo } from 'react';
import { BookOpen } from 'lucide-react';
import { useVerseOfTheDay, verseSource } from '@/features/verses';
import { CONTAINER, DISPLAY, HERO_THEME } from '../hero/heroTheme';
import Reveal from '../shared/Reveal';

/** The words' room while they load: two lines and the source, so About doesn't jump down when they arrive. */
const Loading = () => (
  <div data-verse-loading="" aria-hidden="true" className="flex w-full flex-col items-center gap-3">
    <p className="h-7 w-full max-w-2xl animate-pulse rounded bg-(--hg-line) sm:h-8" />
    <p className="h-7 w-2/3 max-w-xl animate-pulse rounded bg-(--hg-line) sm:h-8" />
    <p className="mt-2 h-5 w-36 animate-pulse rounded bg-(--hg-line)" />
  </div>
);

/**
 * The verse of the day on the homepage (phase M), between the hero and About
 * on their one canvas: no edge above or below it (owner, 2026-12-11: "blend
 * smoothly without any distinction"). A verse that can't load leaves nothing
 * behind, and the hero runs straight into About as before.
 */
const VerseBand = () => {
  const verse = useVerseOfTheDay();
  if (verse.isError && verse.data === undefined) return null;

  return (
    <section
      aria-labelledby="verse-title"
      className={`${HERO_THEME} relative w-full bg-white pb-16 sm:pb-20 lg:pb-24 dark:bg-[#0a1d2e]`}
    >
      <div className={`${CONTAINER} flex flex-col items-center gap-6 text-center`}>
        <h2 id="verse-title" className="flex items-center gap-2 text-sm font-semibold text-(--hg-brand)">
          <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-(--hg-tint)">
            <BookOpen className="size-4" />
          </span>
          Verse of the day
        </h2>
        {verse.isPending ? (
          <Loading />
        ) : (
          <Reveal as="figure" className="flex max-w-3xl flex-col items-center gap-4">
            <blockquote
              className={`text-xl leading-snug font-medium text-balance break-words text-(--hg-ink) sm:text-2xl lg:text-[1.75rem] ${DISPLAY}`}
            >
              <span aria-hidden="true">“</span>
              {verse.data.text}
              <span aria-hidden="true">”</span>
            </blockquote>
            <figcaption className="text-sm font-semibold text-(--hg-muted)">{verseSource(verse.data)}</figcaption>
          </Reveal>
        )}
      </div>
    </section>
  );
};

export default memo(VerseBand);
