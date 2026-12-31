import { useNow } from '@/hooks/useNow';
import { formatDateTime, formatRelativeTime } from '@/lib/format/format';

/**
 * When something happened, as "3 days ago", with the full date and time (in
 * the church's time zone) on hover; nothing when there's no date.
 * @param {{ iso: string | null | undefined, timeZone?: string }} props
 */
export function RelativeTime({ iso, timeZone }) {
  const now = useNow();
  if (!iso) return null;

  return (
    <time dateTime={iso} title={formatDateTime(iso, timeZone)}>
      {formatRelativeTime(iso, now)}
    </time>
  );
}
