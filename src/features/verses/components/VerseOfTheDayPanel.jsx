import { BookOpen } from 'lucide-react';
import { Panel } from '@/components/ui/Panel/Panel';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { useVerseOfTheDay } from '../api/useVerses';
import { verseSource } from '../utils/verseSource';

/**
 * The verse of the day on every Home (phase M): the King James words and
 * where they're from. It's a blessing, not a task, so a verse that can't
 * load leaves no error behind: the panel simply isn't there.
 */
export function VerseOfTheDayPanel() {
  const verse = useVerseOfTheDay();
  if (verse.isError && verse.data === undefined) return null;

  return (
    <Panel icon={BookOpen} title="Verse of the day">
      {verse.isPending ? (
        <div data-verse-skeleton="" aria-hidden="true" className="flex flex-col gap-2 border-l-2 border-primary-200 pl-3">
          <Skeleton className="h-4 w-full max-w-xl" />
          <Skeleton className="h-4 w-3/4 max-w-md" />
          <Skeleton className="mt-1 h-4 w-32" />
        </div>
      ) : (
        <figure className="flex flex-col gap-2 border-l-2 border-primary-200 pl-3">
          <blockquote className="text-section font-medium text-ink wrap-break-word">{verse.data.text}</blockquote>
          <figcaption className="text-ui text-ink-muted">{verseSource(verse.data)}</figcaption>
        </figure>
      )}
    </Panel>
  );
}
