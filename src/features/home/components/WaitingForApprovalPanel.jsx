import { ArrowRight, UserPlus } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button/Button';
import { Panel } from '@/components/ui/Panel/Panel';
import { useJoinRequests } from '@/features/join-requests';
import { useNow } from '@/hooks/useNow';
import { formatRelativeTime } from '@/lib/format/format';

const SHOWN = 3;

/** The first few people waiting for approval, on a church leader's home page (the dark panel). */
export function WaitingForApprovalPanel() {
  const requests = useJoinRequests(1);
  const waiting = requests.data?.data.slice(0, SHOWN) ?? [];
  const now = useNow();

  return (
    <Panel
      tone="feature"
      icon={UserPlus}
      title="Waiting for approval"
      description="People who asked to join with your link."
      aside={
        <Link
          to="/dashboard/join-requests"
          className="inline-flex items-center gap-1.5 rounded-control text-ui font-semibold text-primary-300 hover:text-on-feature focus-visible:outline-2 focus-visible:outline-focus"
        >
          All requests
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      }
    >
      {requests.isPending ? (
        <span className="h-16 animate-pulse rounded-control bg-on-feature/10" aria-hidden="true" />
      ) : requests.isError ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-ui text-on-feature-muted">We couldn’t load the requests.</p>
          <Button variant="feature-outline" size="xs" onClick={() => requests.refetch()}>
            Try again
          </Button>
        </div>
      ) : waiting.length === 0 ? (
        <p className="text-ui text-on-feature-muted">No one is waiting right now.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-on-feature/10">
          {waiting.map((person) => (
            <li
              key={person.id}
              className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-3 first:pt-0 last:pb-0"
            >
              <span className="flex min-w-0 flex-col">
                <span className="text-ui font-semibold break-words">{person.name}</span>
                <span className="text-caption break-all text-on-feature-muted">{person.email}</span>
              </span>
              <span className="text-caption text-on-feature-muted">
                Asked {formatRelativeTime(person.created_at, now)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
