import { useSession } from '@/app/session';
import { Card } from '@/components/ui/Card/Card';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { Switch } from '@/components/ui/Switch/Switch';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { couldNotLoad } from '@/lib/api/queries';
import { formatDateIn } from '@/lib/format/format';
import { useChurchEmails, useSaveChurchEmails } from '../api/useChurchEmails';

const COVERS = 'Welcomes, messages, birthday wishes and news of events you registered for.';

/**
 * The church's own emails to this person, on or off (phase Q): where someone
 * who used "Stop these emails" turns them on again. EmailChoices is the
 * other half: emails about what happens in the app.
 */
export function ChurchEmails() {
  const toast = useToast();
  const { timezone } = useSession().me.church;
  const emails = useChurchEmails();
  const save = useSaveChurchEmails();

  const toggle = (on) =>
    save.mutate(on, {
      onSuccess: () => toast.success(on ? 'You’ll get the church’s emails again' : 'The church’s emails stopped'),
      onError: (error) => toast.error(errorMessage(error)),
    });

  if (emails.isPending)
    return (
      <Card>
        <div data-skeleton-row="" aria-hidden="true" className="flex flex-col gap-1">
          <Skeleton className="h-6 w-56" />
          <Skeleton className="h-3.5 w-80 max-w-full" />
        </div>
      </Card>
    );
  if (couldNotLoad(emails))
    return (
      <Card>
        <ErrorState error={emails.error} onRetry={() => emails.refetch()} />
      </Card>
    );

  const { on, stopped_at: stoppedAt } = emails.data;
  return (
    <Card>
      <div className="flex flex-col gap-1">
        <Switch label="Get the church’s emails" isSelected={on} isDisabled={save.isPending} onChange={toggle} />
        <p className="text-caption text-ink-muted">{COVERS}</p>
        {stoppedAt && (
          <p className="mt-2 text-caption text-ink">
            You stopped these on {formatDateIn(stoppedAt, timezone)}. Turn them on to get them again.
          </p>
        )}
      </div>
    </Card>
  );
}
