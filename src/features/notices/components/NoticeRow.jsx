import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { recipientChip, recipientKey } from '../utils/notices';

/** A notice's row: its name, what it's about and who gets it; the button beside it drops below on narrow screens. */
const ROW = 'flex flex-wrap items-start gap-x-6 gap-y-3 py-4 first:pt-0 last:pb-0';

/**
 * One church-wide notice and who gets it, with a way to change that.
 * @param {{ notice: { notice: string, label: string, description: string, recipients: object[] }, onChange: () => void }} props
 */
export function NoticeRow({ notice, onChange }) {
  return (
    <li className={ROW}>
      <div className="flex min-w-64 flex-1 flex-col gap-1">
        <h3 className="text-ui font-semibold text-ink">{notice.label}</h3>
        <p className="text-caption text-ink-muted">{notice.description}</p>
        <ul aria-label={`Who gets ${notice.label}`} className="mt-1.5 flex flex-wrap gap-1.5">
          {notice.recipients.map((recipient) => {
            const { text, icon } = recipientChip(recipient);
            return (
              <li key={recipientKey(recipient)}>
                <Badge icon={icon}>{text}</Badge>
              </li>
            );
          })}
        </ul>
      </div>
      <Button variant="secondary" size="sm" onClick={onChange} aria-label={`Change who gets ${notice.label}`}>
        Change
      </Button>
    </li>
  );
}

/** A NoticeRow while the notices load: the name, the line about it, a chip and the button. */
export function NoticeRowSkeleton() {
  return (
    <li data-skeleton-row="" className={ROW}>
      <div className="flex min-w-64 flex-1 flex-col gap-1">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-4 w-full max-w-96" />
        <Skeleton className="mt-1.5 h-6 w-32 rounded-full" />
      </div>
      <Skeleton control="sm" className="w-20" />
    </li>
  );
}
