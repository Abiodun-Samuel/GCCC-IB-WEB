import { formatDuration, durationWords } from '../utils/sermonTime';

/**
 * A sermon's length on its picture, as a player shows it ("1:02:03"); read
 * out in words. Nothing when YouTube gave no length.
 * @param {{ seconds: number | null }} props
 */
export function SermonLength({ seconds }) {
  const clock = formatDuration(seconds);
  if (!clock) return null;
  return (
    <span className="absolute right-2 bottom-2 rounded-inner bg-feature/90 px-1.5 py-0.5 text-micro font-semibold text-on-feature tabular-nums">
      <span aria-hidden="true">{clock}</span>
      <span className="sr-only">{`Length ${durationWords(seconds)}`}</span>
    </span>
  );
}
