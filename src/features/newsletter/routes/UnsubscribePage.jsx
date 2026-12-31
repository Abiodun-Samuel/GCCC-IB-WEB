import { useSearchParams } from 'react-router';
import { AuthCard } from '@/components/ui/AuthCard/AuthCard';
import { AuthQuestionSkeleton } from '@/components/ui/AuthCard/AuthQuestionSkeleton';
import { Button } from '@/components/ui/Button/Button';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { FormError } from '@/components/ui/FormError/FormError';
import { Link } from '@/components/ui/Link/Link';
import { isApiError } from '@/lib/api/errors';
import { useNewsletterLink, useUnsubscribe } from '../api/useNewsletterSignUp';
import { SIGN_UP_PATH } from '../utils/paths';

const TITLE = 'Unsubscribe from the newsletter?';

/**
 * Where a newsletter's "Unsubscribe" link goes (ADR 0067): no sign-in, the
 * link's token is the permission. It asks first (a mail scanner opening the
 * link mustn't unsubscribe anyone), then says it's done. Only the newsletter
 * stops; the church's other emails have their own link (StopEmailsPage).
 */
export function UnsubscribePage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const link = useNewsletterLink(token);
  const unsubscribe = useUnsubscribe();

  if (!token || (isApiError(link.error) && link.error.status === 404)) {
    return (
      <AuthCard
        title="This link doesn’t work"
        description="It may have been cut short. Open it again from the newsletter, or reply to it and ask the church to unsubscribe you."
      />
    );
  }
  if (link.isPending) return <AuthQuestionSkeleton title={TITLE} />;
  if (link.isError) {
    return (
      <AuthCard title={TITLE}>
        <ErrorState error={link.error} onRetry={() => link.refetch()} />
      </AuthCard>
    );
  }

  const church = link.data.church_name;
  if (link.data.status === 'unsubscribed' || unsubscribe.isSuccess) {
    return (
      <AuthCard title="You’re unsubscribed" description={`${church} won’t send you the newsletter any more.`}>
        <p className="text-ui text-ink-muted">
          Changed your mind? <Link to={SIGN_UP_PATH}>Sign up again</Link> on our website.
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={`Unsubscribe from ${church}’s newsletter?`} description="Only the newsletter stops. Other emails from the church carry on.">
      <div className="flex flex-col gap-4">
        <FormError error={unsubscribe.error} />
        <Button onClick={() => unsubscribe.mutate(token)} loading={unsubscribe.isPending} className="w-full">
          Unsubscribe
        </Button>
      </div>
    </AuthCard>
  );
}
