import { MailCheck } from 'lucide-react';
import { useSession } from '@/app/session';
import { CompactStats, CompactStatsSkeleton } from '@/components/ui/CompactStats/CompactStats';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { Panel } from '@/components/ui/Panel/Panel';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { couldNotLoad } from '@/lib/api/queries';
import { formatCount, formatShortDateTime } from '@/lib/format/format';
import { useEmailHealth } from '../api/useLeaderHome';

const ROW =
  'flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line pt-2.5 first:border-t-0 first:pt-0';
const GRID = 'grid-cols-2 sm:grid-cols-3';

/**
 * The super admin's email health (phase F, spec 12; owner, 2026-12-10): the
 * last 7 days' emails to people sent, skipped and failed, app emails that
 * failed, addresses that bounced for good and emails marked as spam (from
 * ZeptoMail's webhook, phase Q), and the latest failures, each opening its
 * message.
 */
export function EmailHealthPanel() {
  const { me } = useSession();
  const health = useEmailHealth();
  const timeZone = me.church.timezone;

  let body;
  if (health.isPending)
    body = (
      <div aria-hidden="true" className="flex flex-col gap-4">
        <CompactStatsSkeleton count={6} className={GRID} />
        {/* What failed: a line where "Nothing failed this week." or the latest failures go. */}
        <Skeleton data-skeleton-failures="" className="h-4 w-48" />
      </div>
    );
  else if (couldNotLoad(health)) body = <ErrorState error={health.error} onRetry={() => health.refetch()} />;
  else {
    const { people, app_failed: appFailed, bounced, spam, failures } = health.data;
    const counts = [
      ['Sent', people.sent, false],
      ['Skipped', people.skipped, false],
      ['Failed', people.failed, true],
      ['Sign-in and notice emails that failed', appFailed, true],
      ['Addresses that bounced', bounced, true],
      ['Marked as spam', spam, true],
    ];
    body = (
      <div className="flex flex-col gap-4">
        <CompactStats
          label="The last 7 days"
          className={GRID}
          stats={counts.map(([label, value, warn]) => ({
            label,
            value: formatCount(value),
            warn: warn && value > 0,
          }))}
        />
        {failures.length === 0 ? (
          <p className="text-ui text-ink-muted">Nothing failed this week.</p>
        ) : (
          <div className="flex flex-col gap-2">
            <h3 className="text-caption font-medium text-ink-muted">Latest failures</h3>
            <ul aria-label="Latest failures" className="flex flex-col gap-2.5">
              {failures.map((failure, index) => (
                <li key={`${failure.message_id}-${index}`} className={ROW}>
                  <span className="flex min-w-48 flex-1 flex-col">
                    <Link
                      to={`/dashboard/messages/${failure.message_id}`}
                      className="self-start text-ui wrap-break-word"
                    >
                      {failure.subject}
                    </Link>
                    <span className="text-caption text-ink-muted">
                      {failure.person_name ?? 'Deleted person'}
                    </span>
                  </span>
                  <span className="text-caption text-ink-muted">
                    {formatShortDateTime(failure.failed_at, timeZone)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  return (
    <Panel icon={MailCheck} title="Email health" description="The last 7 days.">
      {body}
    </Panel>
  );
}
