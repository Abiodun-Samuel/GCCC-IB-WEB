import { useSearchParams } from 'react-router';
import { AuthCard } from '@/components/ui/AuthCard/AuthCard';
import { AuthQuestionSkeleton } from '@/components/ui/AuthCard/AuthQuestionSkeleton';
import { Button } from '@/components/ui/Button/Button';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { FormError } from '@/components/ui/FormError/FormError';
import { Link } from '@/components/ui/Link/Link';
import { isApiError } from '@/lib/api/errors';
import { useEmailPreferences, useStopEmails } from '../api/useMessages';

function BrokenLink() {
  return (
    <AuthCard
      title="This link doesn’t work"
      description="It may have been cut short. Open it again from the email, or reply to the email and ask the church to stop."
    />
  );
}

/**
 * Where an email's "Stop these emails" link goes (2C item 1, spec 8): no
 * sign-in, the link's token is the permission. It asks first (a mail
 * scanner opening the link mustn't stop anything), then says it's done. The
 * person isn't closed; only emails stop.
 */
export function StopEmailsPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const preferences = useEmailPreferences(token);
  const stop = useStopEmails();

  if (!token || (isApiError(preferences.error) && preferences.error.status === 404)) return <BrokenLink />;
  if (preferences.isPending) return <AuthQuestionSkeleton title="Stop these emails?" />;
  if (preferences.isError) {
    return (
      <AuthCard title="Stop these emails?">
        <ErrorState error={preferences.error} onRetry={() => preferences.refetch()} />
      </AuthCard>
    );
  }

  const church = preferences.data.church_name;
  if (preferences.data.stopped || stop.isSuccess) {
    return (
      <AuthCard title="Done" description={`${church} won’t send you any more emails.`}>
        <p className="text-ui text-ink-muted">
          Changed your mind? Turn them on again in <Link to="/dashboard/profile">My profile</Link>, or reply to one of their emails and ask.
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title={`Stop emails from ${church}?`}
      description="You won’t get any more emails from them. They may still call or message you; ask them if you’d like that to stop too."
    >
      <div className="flex flex-col gap-4">
        <FormError error={stop.error} />
        <Button onClick={() => stop.mutate(token)} loading={stop.isPending} className="w-full">
          Stop these emails
        </Button>
      </div>
    </AuthCard>
  );
}
