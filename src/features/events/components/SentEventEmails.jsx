import { Send } from 'lucide-react';
import { Badge } from '@/components/ui/Badge/Badge';
import { Pagination } from '@/components/ui/Pagination/Pagination';
import { Panel } from '@/components/ui/Panel/Panel';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { formatDateTime, plural } from '@/lib/format/format';

/** How many an event's email goes to. A family may register with one address, so it counts addresses, not people. */
export const addresses = (count) => plural(count, 'email address', 'email addresses');

/**
 * The emails already sent to everyone registered for an event, newest
 * first: the subject and first words as written, to how many, by whom and
 * when. A Panel by its round icon (design A).
 * @param {{ emails: object[], meta: object, timeZone: string, onPageChange: (page: number) => void, className?: string }} props
 */
export function SentEventEmails({ emails, meta, timeZone, onPageChange, className }) {
  return (
    <Panel icon={Send} title="Sent" className={className}>
      {emails.length === 0 ? (
        <p className="text-ui text-ink-muted">Nothing sent yet. Emails to everyone registered show here.</p>
      ) : (
        <>
          <ul className="flex flex-col divide-y divide-line">
            {emails.map((email) => (
              <li key={email.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="min-w-0 text-ui font-semibold wrap-break-word text-ink">{email.subject}</span>
                  {!email.sent_at && <Badge size="xs">Sending</Badge>}
                </span>
                {email.preview && <p className="line-clamp-2 text-ui wrap-break-word text-ink-muted">{email.preview}</p>}
                <p className="text-caption text-ink-muted">
                  {`To ${addresses(email.recipients)}, by ${email.sender?.name ?? 'an admin no longer here'}, ${formatDateTime(email.created_at, timeZone)}`}
                </p>
              </li>
            ))}
          </ul>
          <Pagination meta={meta} onPageChange={onPageChange} />
        </>
      )}
    </Panel>
  );
}

/** The list while it loads: two emails' three lines each, under its title. */
export function SentEventEmailsSkeleton({ className }) {
  return (
    <Panel icon={Send} title="Sent" className={className}>
      <div aria-hidden="true" className="flex flex-col divide-y divide-line">
        {[0, 1].map((row) => (
          <div key={row} data-sent-skeleton="" className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3 w-64 max-w-full" />
          </div>
        ))}
      </div>
    </Panel>
  );
}
